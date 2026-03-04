import Product from '../models/Product.js';
import {
  cacheGet,
  cacheSet,
  cacheDelete,
  cacheClear,
} from '../../../../shared/redis.js';
import logger from '../../../../shared/logger.js';

export class ProductService {
  /**
   * Create new product
   * @param {Object} productData - Product data
   * @param {String} userId - User ID of creator
   * @returns {Object} - Created product
   */
  async createProduct(productData, userId) {
    const product = await Product.create({ ...productData, createdBy: userId });
    
    // Invalidate cache
    await cacheClear('products:*');
    
    logger.info(`Product created: ${product._id}`);
    return product;
  }

  /**
   * Get product by ID
   * @param {String} productId - Product ID
   * @returns {Object} - Product object
   */
  async getProductById(productId) {
    try {
      // Try to get from cache
      const cached = await cacheGet(`product:${productId}`);
      if (cached) {
        logger.info(`Product retrieved from cache: ${productId}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      logger.warn('Redis cache error:', error.message);
    }

    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Cache the product
    try {
      await cacheSet(`product:${productId}`, JSON.stringify(product), 3600); // 1 hour TTL
    } catch (error) {
      logger.warn('Failed to cache product:', error.message);
    }

    return product;
  }

  /**
   * Get all products with pagination
   * @param {Number} page - Page number
   * @param {Number} limit - Items per page
   * @returns {Object} - Paginated products
   */
  async getAllProducts(page = 1, limit = 10) {
    try {
      const cacheKey = `products:page:${page}:limit:${limit}`;
      const cached = await cacheGet(cacheKey);
      if (cached) {
        logger.info(`Products retrieved from cache: page ${page}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      logger.warn('Redis cache error:', error.message);
    }

    const result = await Product.findAll({}, limit);

    // Cache the result
    try {
      await cacheSet(`products:page:${page}:limit:${limit}`, JSON.stringify(result), 1800); // 30 min TTL
    } catch (error) {
      logger.warn('Failed to cache products list:', error.message);
    }

    return result;
  }

  /**
   * Get products by category
   * @param {String} category - Category name
   * @returns {Array} - Products in category
   */
  async getProductsByCategory(category) {
    try {
      const cached = await cacheGet(`products:category:${category}`);
      if (cached) {
        logger.info(`Products retrieved from cache for category: ${category}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      logger.warn('Redis cache error:', error.message);
    }

    const products = await Product.findByCategory(category);

    // Cache the result
    try {
      await cacheSet(`products:category:${category}`, JSON.stringify(products), 1800);
    } catch (error) {
      logger.warn('Failed to cache category products:', error.message);
    }

    return products;
  }

  /**
   * Update product
   * @param {String} productId - Product ID
   * @param {Object} updateData - Data to update
   * @param {String} userId - User ID (for permission check)
   * @returns {Object} - Updated product
   */
  async updateProduct(productId, updateData, userId) {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Check if user is creator or admin
    if (String(product.createdBy) !== String(userId)) {
      throw new Error('Insufficient permissions');
    }

    const updated = await Product.update(productId, updateData);

    // Invalidate caches
    try {
      await cacheDelete(`product:${productId}`);
      await cacheClear('products:*');
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Product updated: ${productId}`);
    return updated;
  }

  /**
   * Delete product
   * @param {String} productId - Product ID
   * @param {String} userId - User ID (for permission check)
   * @returns {Boolean} - Success status
   */
  async deleteProduct(productId, userId) {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Check if user is creator or admin
    if (String(product.createdBy) !== String(userId)) {
      throw new Error('Insufficient permissions');
    }

    await Product.delete(productId);

    // Invalidate caches
    try {
      await cacheDelete(`product:${productId}`);
      await cacheClear('products:*');
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Product deleted: ${productId}`);
    return true;
  }

  /**
   * Decrease product stock
   * @param {String} productId - Product ID
   * @param {Number} quantity - Quantity to decrease
   * @returns {Object} - Updated product
   */
  async decreaseStock(productId, quantity) {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    if (product.stock < quantity) {
      throw new Error('Insufficient stock');
    }

    const updated = await Product.decreaseStock(productId, quantity);

    // Invalidate cache
    try {
      await cacheDelete(`product:${productId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Product stock decreased: ${productId}, quantity: ${quantity}`);
    return updated;
  }

  /**
   * Increase product stock
   * @param {String} productId - Product ID
   * @param {Number} quantity - Quantity to increase
   * @returns {Object} - Updated product
   */
  async increaseStock(productId, quantity) {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    const updated = await Product.increaseStock(productId, quantity);

    // Invalidate cache
    try {
      await cacheDelete(`product:${productId}`);
    } catch (error) {
      logger.warn('Failed to invalidate cache:', error.message);
    }

    logger.info(`Product stock increased: ${productId}, quantity: ${quantity}`);
    return updated;
  }
}

export default new ProductService();
