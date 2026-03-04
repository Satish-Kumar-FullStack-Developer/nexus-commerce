import paymentService from '../services/PaymentService.js';
import { ApiError } from '../../../../shared/errorHandler.js';
import logger from '../../../../shared/logger.js';

export class PaymentController {
  /**
   * Process payment
   */
  async processPayment(req, res, next) {
    try {
      // Check if user is authenticated
      if (!req.user || !req.user.id) {
        return res.status(401).json({
          success: false,
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
        });
      }

      logger.info('Processing payment with data:', { userId: req.user.id, ...req.validatedData });
      
      const payment = await paymentService.processPayment({
        userId: req.user.id,
        ...req.validatedData,
      });

      if (!payment) {
        throw new Error('Payment service returned undefined/null result');
      }

      logger.info('Payment processed successfully:', payment._id);
      
      res.status(201).json({
        success: true,
        message: 'Payment processed',
        data: payment,
      });
    } catch (error) {
      logger.error('Process payment error:', error.message, error.stack);
      next(new ApiError(error.message, 400, 'PAYMENT_PROCESSING_FAILED'));
    }
  }

  /**
   * Get payment by ID
   */
  async getPayment(req, res, next) {
    try {
      const payment = await paymentService.getPaymentById(req.params.id);

      // Authorization check
      if (payment.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to view this payment',
        });
      }

      res.status(200).json({
        success: true,
        data: payment,
      });
    } catch (error) {
      logger.error('Get payment error:', error.message);
      next(new ApiError(error.message, 404, 'PAYMENT_NOT_FOUND'));
    }
  }

  /**
   * Get payment by order ID
   */
  async getPaymentByOrderId(req, res, next) {
    try {
      const payment = await paymentService.getPaymentByOrderId(req.params.orderId);

      // Authorization check
      if (payment.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to view this payment',
        });
      }

      res.status(200).json({
        success: true,
        data: payment,
      });
    } catch (error) {
      logger.error('Get payment by order error:', error.message);
      next(new ApiError(error.message, 404, 'PAYMENT_NOT_FOUND'));
    }
  }

  /**
   * Get user payments
   */
  async getUserPayments(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const result = await paymentService.getUserPayments(req.user.id, page, limit);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error('Get user payments error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Get all payments (admin)
   */
  async getAllPayments(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const result = await paymentService.getAllPayments(page, limit);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error('Get all payments error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Refund payment
   */
  async refundPayment(req, res, next) {
    try {
      const payment = await paymentService.getPaymentById(req.params.id);

      // Authorization check
      if (payment.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to refund this payment',
        });
      }

      const refunded = await paymentService.refundPayment(
        req.params.id,
        req.validatedData?.amount
      );

      res.status(200).json({
        success: true,
        message: 'Payment refunded successfully',
        data: refunded,
      });
    } catch (error) {
      logger.error('Refund payment error:', error.message);
      next(new ApiError(error.message, 400, 'REFUND_FAILED'));
    }
  }
}

export default new PaymentController();
