import Payment, { PAYMENT_STATUS } from '../models/Payment.js';
import { publishEvent } from '../../../../shared/rabbitmq.js';
import { cacheGet, cacheSet, cacheDelete } from '../../../../shared/redis.js';
import logger from '../../../../shared/logger.js';

export class PaymentService {
  /**
   * Process payment
   * @param {Object} paymentData - Payment data
   * @returns {Object} - Payment object
   */
  async processPayment(paymentData) {
    try {
      logger.info('PaymentService.processPayment called with:', { 
        orderId: paymentData.orderId,
        userId: paymentData.userId,
        amount: paymentData.amount,
        paymentMethod: paymentData.paymentMethod,
      });

      if (!paymentData.orderId || !paymentData.userId || !paymentData.amount) {
        throw new Error(`Missing required payment data: orderId=${paymentData.orderId}, userId=${paymentData.userId}, amount=${paymentData.amount}`);
      }

      const payment = await Payment.create({
        orderId: paymentData.orderId,
        userId: paymentData.userId,
        amount: paymentData.amount,
        currency: paymentData.currency || 'USD',
        paymentMethod: paymentData.paymentMethod || 'credit_card',
        cardToken: paymentData.cardToken, // In production, never store this
      });

      if (!payment) {
        throw new Error('Payment.create() returned undefined or null');
      }

      if (!payment._id) {
        throw new Error(`Payment created but missing _id. Payment object: ${JSON.stringify(payment)}`);
      }

      logger.info(`Payment created with ID: ${payment._id}`);

      // Simulate payment processing
      const isSuccessful = Math.random() > 0.1; // 90% success rate for demo

      if (isSuccessful) {
        const updated = await Payment.updateStatus(payment._id, PAYMENT_STATUS.SUCCESS);

        if (!updated) {
          throw new Error('Payment.updateStatus() returned undefined after SUCCESS status update');
        }

        // Publish payment success event
        try {
          await publishEvent('payments', 'payment.success', {
            paymentId: updated._id,
            orderId: updated.orderId,
            userId: updated.userId,
            amount: updated.amount,
            timestamp: new Date(),
          });
        } catch (error) {
          logger.warn('Failed to publish payment.success event:', error.message);
          // Add to DLQ for retry
          await this.addToDeadLetterQueue(updated);
        }

        logger.info(`Payment processed successfully: ${payment._id}`);
        return updated;
      } else {
        const updated = await Payment.updateStatus(payment._id, PAYMENT_STATUS.FAILED);

        if (!updated) {
          throw new Error('Payment.updateStatus() returned undefined after FAILED status update');
        }

        // Publish payment failed event
        try {
          await publishEvent('payments', 'payment.failed', {
            paymentId: updated._id,
            orderId: updated.orderId,
            userId: updated.userId,
            reason: 'Payment gateway declined',
            timestamp: new Date(),
          });
        } catch (error) {
          logger.warn('Failed to publish payment.failed event:', error.message);
          await this.addToDeadLetterQueue(updated);
        }

        logger.info(`Payment failed: ${payment._id}`);
        return updated;
      }
    } catch (error) {
      logger.error('PaymentService.processPayment error:', error.message, error.stack);
      throw error;
    }
  }

  /**
   * Get payment by ID
   * @param {String} paymentId - Payment ID
   * @returns {Object} - Payment object
   */
  async getPaymentById(paymentId) {
    try {
      const cached = await cacheGet(`payment:${paymentId}`);
      if (cached) {
        logger.info(`Payment retrieved from cache: ${paymentId}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      logger.warn('Redis cache error:', error.message);
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    try {
      await cacheSet(`payment:${paymentId}`, JSON.stringify(payment), 3600);
    } catch (error) {
      logger.warn('Failed to cache payment:', error.message);
    }

    return payment;
  }

  /**
   * Get payment by order ID
   * @param {String} orderId - Order ID
   * @returns {Object} - Payment object
   */
  async getPaymentByOrderId(orderId) {
    const payment = await Payment.findByOrderId(orderId);
    if (!payment) {
      throw new Error('Payment not found for this order');
    }
    return payment;
  }

  /**
   * Get user payments
   * @param {String} userId - User ID
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} - Paginated payments
   */
  async getUserPayments(userId, page = 1, limit = 10) {
    const userPayments = await Payment.findByUserId(userId);
    const total = userPayments.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const payments = userPayments.slice(startIndex, endIndex);

    return {
      data: payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get all payments (admin)
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} - Paginated payments
   */
  async getAllPayments(page = 1, limit = 10) {
    const allPayments = await Payment.findAll();
    const total = allPayments.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const payments = allPayments.slice(startIndex, endIndex);

    return {
      data: payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Refund payment
   * @param {String} paymentId - Payment ID
   * @param {Number} amount - Refund amount (optional, full refund if not provided)
   * @returns {Object} - Refunded payment
   */
  async refundPayment(paymentId, amount) {
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== PAYMENT_STATUS.SUCCESS) {
      throw new Error('Can only refund successful payments');
    }

    const refundAmount = amount || payment.amount;
    if (refundAmount > payment.amount) {
      throw new Error('Refund amount exceeds payment amount');
    }

    const updated = await Payment.update(paymentId, {
      status: PAYMENT_STATUS.REFUNDED,
      refundAmount,
    });

    // Publish refund event
    try {
      await publishEvent('payments', 'payment.refunded', {
        paymentId: updated._id,
        orderId: updated.orderId,
        refundAmount,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish payment.refunded event:', error.message);
    }

    // Invalidate cache
    try {
      await cacheDelete(`payment:${paymentId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Payment refunded: ${paymentId}`);
    return updated;
  }

  /**
   * Add payment to dead letter queue for retry
   * @param {Object} payment - Payment object
   */
  async addToDeadLetterQueue(payment) {
    logger.info(`Adding payment to DLQ for retry: ${payment._id}`);
    // In production, publish to DLQ for retry mechanism
  }
}

export default new PaymentService();
