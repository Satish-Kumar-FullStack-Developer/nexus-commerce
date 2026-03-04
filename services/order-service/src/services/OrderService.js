import Order, { ORDER_STATUS } from '../models/Order.js';
import { publishEvent, getChannel } from '../../../../shared/rabbitmq.js';
import { cacheGet, cacheSet, cacheDelete } from '../../../../shared/redis.js';
import logger from '../../../../shared/logger.js';

export class OrderService {
  /**
   * Create new order
   * @param {Object} orderData - Order data with items array
   * @returns {Object} - Created order
   */
  async createOrder(orderData) {
    const order = await Order.create({
      userId: orderData.userId,
      items: orderData.items,
      totalAmount: orderData.totalAmount,
      shippingAddress: orderData.shippingAddress,
      paymentMethod: orderData.paymentMethod,
    });

    // Publish order created event for other services
    try {
      await publishEvent('orders', 'order.created', {
        orderId: order._id,
        userId: order.userId,
        items: order.items,
        totalAmount: order.totalAmount,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish order.created event:', error.message);
    }

    logger.info(`Order created: ${order._id}`);
    return order;
  }

  /**
   * Get order by ID
   * @param {String} orderId - Order ID
   * @returns {Object} - Order object
   */
  async getOrderById(orderId) {
    try {
      const cached = await cacheGet(`order:${orderId}`);
      if (cached) {
        logger.info(`Order retrieved from cache: ${orderId}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      logger.warn('Redis cache error:', error.message);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    try {
      await cacheSet(`order:${orderId}`, JSON.stringify(order), 3600);
    } catch (error) {
      logger.warn('Failed to cache order:', error.message);
    }

    return order;
  }

  /**
   * Get user orders with pagination
   * @param {String} userId - User ID
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} - Paginated orders
   */
  async getUserOrders(userId, page = 1, limit = 10) {
    const userOrders = await Order.findByUserId(userId);
    const total = userOrders.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const orders = userOrders.slice(startIndex, endIndex);

    return {
      data: orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get all orders
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} - Paginated orders
   */
  async getAllOrders(page = 1, limit = 10) {
    const allOrders = await Order.findAll(limit);
    const total = allOrders.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const orders = allOrders.slice(startIndex, endIndex);

    return {
      data: orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update order status
   * @param {String} orderId - Order ID
   * @param {String} status - New status
   * @returns {Object} - Updated order
   */
  async updateOrderStatus(orderId, status) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    if (!Object.values(ORDER_STATUS).includes(status)) {
      throw new Error('Invalid order status');
    }

    const updated = await Order.updateStatus(orderId, status);

    // Publish status update event
    try {
      await publishEvent('orders', 'order.status_updated', {
        orderId: updated._id,
        userId: updated.userId,
        status: updated.status,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish order.status_updated event:', error.message);
    }

    // Invalidate cache
    try {
      await cacheDelete(`order:${orderId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Order status updated: ${orderId} -> ${status}`);
    return updated;
  }

  /**
   * Cancel order
   * @param {String} orderId - Order ID
   * @returns {Object} - Cancelled order
   */
  async cancelOrder(orderId) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    if (order.status !== ORDER_STATUS.PENDING) {
      throw new Error('Can only cancel pending orders');
    }

    const cancelled = await Order.updateStatus(orderId, ORDER_STATUS.CANCELLED);

    // Publish order cancelled event
    try {
      await publishEvent('orders', 'order.cancelled', {
        orderId: cancelled._id,
        userId: cancelled.userId,
        items: cancelled.items,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish order.cancelled event:', error.message);
    }

    // Invalidate cache
    try {
      await cacheDelete(`order:${orderId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Order cancelled: ${orderId}`);
    return cancelled;
  }

  /**
   * Handle payment success event
   * @param {Object} paymentData - Payment data from payment service
   */
  async handlePaymentSuccess(paymentData) {
    const { orderId, paymentId, amount } = paymentData;

    const order = await Order.findById(orderId);
    if (!order) {
      logger.error(`Order not found for payment: ${orderId}`);
      return;
    }

    // Update order status
    const updated = await Order.updateStatus(orderId, ORDER_STATUS.CONFIRMED);

    // Publish payment confirmed event
    try {
      await publishEvent('orders', 'payment.confirmed', {
        orderId: updated._id,
        paymentId,
        amount,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish payment.confirmed event:', error.message);
    }

    // Invalidate cache
    try {
      await cacheDelete(`order:${orderId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Payment confirmed for order: ${orderId}`);
  }

  /**
   * Handle payment failed event
   * @param {Object} paymentData - Payment data from payment service
   */
  async handlePaymentFailed(paymentData) {
    const { orderId, reason } = paymentData;

    const order = await Order.findById(orderId);
    if (!order) {
      logger.error(`Order not found for payment failure: ${orderId}`);
      return;
    }

    // Update order status
    const updated = await Order.updateStatus(orderId, ORDER_STATUS.FAILED);

    // Publish payment failed event
    try {
      await publishEvent('orders', 'payment.failed', {
        orderId: updated._id,
        reason,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.warn('Failed to publish payment.failed event:', error.message);
    }

    // Invalidate cache
    try {
      await cacheDelete(`order:${orderId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Payment failed for order: ${orderId}, reason: ${reason}`);
  }
}

export default new OrderService();
