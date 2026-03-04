import { getCollection, ObjectId } from '../../../../shared/mongodb.js';
import logger from '../../../../shared/logger.js';

/**
 * Product Repository Pattern
 * Handles all product database operations
 * Async-first approach for MongoDB
 */
class Product {
  static async create(productData) {
    try {
      const result = await getCollection('products').insertOne({
        ...productData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return await this.findById(result.insertedId);
    } catch (error) {
      logger.error('Error creating product:', error.message);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const productId = typeof id === 'string' ? new ObjectId(id) : id;
      return await getCollection('products').findOne({ _id: productId });
    } catch (error) {
      logger.error('Error finding product:', error.message);
      throw error;
    }
  }

  static async findAll(filters = {}, limit = 100) {
    try {
      return await getCollection('products').find(filters).limit(limit).toArray();
    } catch (error) {
      logger.error('Error finding products:', error.message);
      throw error;
    }
  }

  static async findByCategory(category) {
    try {
      return await getCollection('products').find({ category }).toArray();
    } catch (error) {
      logger.error('Error finding products by category:', error.message);
      throw error;
    }
  }

  static async update(id, updateData) {
    try {
      const productId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('products').findOneAndUpdate(
        { _id: productId },
        {
          $set: {
            ...updateData,
            updatedAt: new Date(),
          },
        },
        { returnDocument: 'after' }
      );
      return result.value;
    } catch (error) {
      logger.error('Error updating product:', error.message);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const productId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('products').deleteOne({ _id: productId });
      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Error deleting product:', error.message);
      throw error;
    }
  }

  static async decreaseStock(id, quantity) {
    try {
      const productId = typeof id === 'string' ? new ObjectId(id) : id;
      const product = await this.findById(productId);
      if (!product) return null;
      if (product.stock < quantity) return null;

      const result = await getCollection('products').findOneAndUpdate(
        { _id: productId },
        {
          $inc: { stock: -quantity },
          $set: { updatedAt: new Date() },
        },
        { returnDocument: 'after' }
      );
      return result.value;
    } catch (error) {
      logger.error('Error decreasing stock:', error.message);
      throw error;
    }
  }

  static async increaseStock(id, quantity) {
    try {
      const productId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('products').findOneAndUpdate(
        { _id: productId },
        {
          $inc: { stock: quantity },
          $set: { updatedAt: new Date() },
        },
        { returnDocument: 'after' }
      );
      return result.value;
    } catch (error) {
      logger.error('Error increasing stock:', error.message);
      throw error;
    }
  }
}

export default Product;
