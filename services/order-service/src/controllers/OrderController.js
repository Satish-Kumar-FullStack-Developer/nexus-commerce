import orderService from '../services/OrderService.js';
import { ApiError } from '../../../../shared/errorHandler.js';
import logger from '../../../../shared/logger.js';

export class OrderController {
  /**
   * Create order
   */
  async createOrder(req, res, next) {
    try {
      const order = await orderService.createOrder({
        userId: req.user.id,
        ...req.validatedData,
      });
      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: order,
      });
    } catch (error) {
      logger.error('Create order error:', error.message);
      next(new ApiError(error.message, 400, 'ORDER_CREATION_FAILED'));
    }
  }

  /**
   * Get order by ID
   */
  async getOrder(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.params.id);

      // Check authorization
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to view this order',
        });
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      logger.error('Get order error:', error.message);
      next(new ApiError(error.message, 404, 'ORDER_NOT_FOUND'));
    }
  }

  /**
   * Get user orders
   */
  async getUserOrders(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const result = await orderService.getUserOrders(req.user.id, page, limit);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error('Get user orders error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Get all orders (admin only)
   */
  async getAllOrders(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const result = await orderService.getAllOrders(page, limit);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error('Get all orders error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Update order status (admin only)
   */
  async updateOrderStatus(req, res, next) {
    try {
      const order = await orderService.updateOrderStatus(
        req.params.id,
        req.validatedData.status
      );
      res.status(200).json({
        success: true,
        message: 'Order status updated successfully',
        data: order,
      });
    } catch (error) {
      logger.error('Update order status error:', error.message);
      next(new ApiError(error.message, 400, 'STATUS_UPDATE_FAILED'));
    }
  }

  /**
   * Cancel order
   */
  async cancelOrder(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.params.id);

      // Check authorization
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to cancel this order',
        });
      }

      const cancelled = await orderService.cancelOrder(req.params.id);
      res.status(200).json({
        success: true,
        message: 'Order cancelled successfully',
        data: cancelled,
      });
    } catch (error) {
      logger.error('Cancel order error:', error.message);
      next(new ApiError(error.message, 400, 'CANCEL_FAILED'));
    }
  }
}

export default new OrderController();
