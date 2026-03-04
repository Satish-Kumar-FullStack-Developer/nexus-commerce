import productService from '../services/ProductService.js';
import { ApiError } from '../../../../shared/errorHandler.js';
import logger from '../../../../shared/logger.js';

export class ProductController {
  /**
   * Create product
   */
  async createProduct(req, res, next) {
    try {
      const product = await productService.createProduct(req.validatedData, req.user.id);
      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product,
      });
    } catch (error) {
      logger.error('Create product error:', error.message);
      next(new ApiError(error.message, 400, 'PRODUCT_CREATION_FAILED'));
    }
  }

  /**
   * Get product by ID
   */
  async getProduct(req, res, next) {
    try {
      const product = await productService.getProductById(req.params.id);
      res.status(200).json({
        success: true,
        data: product,
      });
    } catch (error) {
      logger.error('Get product error:', error.message);
      next(new ApiError(error.message, 404, 'PRODUCT_NOT_FOUND'));
    }
  }

  /**
   * Get all products
   */
  async getAllProducts(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const result = await productService.getAllProducts(page, limit);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      logger.error('Get all products error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(req, res, next) {
    try {
      const products = await productService.getProductsByCategory(
        req.params.category
      );
      res.status(200).json({
        success: true,
        data: products,
      });
    } catch (error) {
      logger.error('Get category products error:', error.message);
      next(new ApiError(error.message, 400, 'FETCH_FAILED'));
    }
  }

  /**
   * Update product
   */
  async updateProduct(req, res, next) {
    try {
      const product = await productService.updateProduct(
        req.params.id,
        req.validatedData,
        req.user.id
      );
      res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: product,
      });
    } catch (error) {
      logger.error('Update product error:', error.message);
      next(new ApiError(error.message, 400, 'UPDATE_FAILED'));
    }
  }

  /**
   * Delete product
   */
  async deleteProduct(req, res, next) {
    try {
      await productService.deleteProduct(req.params.id, req.user.id);
      res.status(200).json({
        success: true,
        message: 'Product deleted successfully',
      });
    } catch (error) {
      logger.error('Delete product error:', error.message);
      next(new ApiError(error.message, 400, 'DELETE_FAILED'));
    }
  }

  /**
   * Decrease stock
   */
  async decreaseStock(req, res, next) {
    try {
      const product = await productService.decreaseStock(
        req.params.id,
        req.validatedData.quantity
      );
      res.status(200).json({
        success: true,
        message: 'Stock decreased successfully',
        data: product,
      });
    } catch (error) {
      logger.error('Decrease stock error:', error.message);
      next(new ApiError(error.message, 400, 'STOCK_UPDATE_FAILED'));
    }
  }

  /**
   * Increase stock
   */
  async increaseStock(req, res, next) {
    try {
      const product = await productService.increaseStock(
        req.params.id,
        req.validatedData.quantity
      );
      res.status(200).json({
        success: true,
        message: 'Stock increased successfully',
        data: product,
      });
    } catch (error) {
      logger.error('Increase stock error:', error.message);
      next(new ApiError(error.message, 400, 'STOCK_UPDATE_FAILED'));
    }
  }
}

export default new ProductController();
