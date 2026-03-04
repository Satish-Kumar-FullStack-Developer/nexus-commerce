import { getCollection, ObjectId } from '../../../../shared/mongodb.js';
import logger from '../../../../shared/logger.js';

// Order statuses
export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
};

/**
 * Order Repository Pattern
 * Handles all order database operations
 * Async-first approach for MongoDB
 */
class Order {
  static async create(orderData) {
    try {
      const result = await getCollection('orders').insertOne({
        ...orderData,
        status: ORDER_STATUS.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return await this.findById(result.insertedId);
    } catch (error) {
      logger.error('Error creating order:', error.message);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const orderId = typeof id === 'string' ? new ObjectId(id) : id;
      return await getCollection('orders').findOne({ _id: orderId });
    } catch (error) {
      logger.error('Error finding order:', error.message);
      throw error;
    }
  }

  static async findByUserId(userId) {
    try {
      return await getCollection('orders').find({ userId }).toArray();
    } catch (error) {
      logger.error('Error finding orders by user:', error.message);
      throw error;
    }
  }

  static async findAll(limit = 100) {
    try {
      return await getCollection('orders').find({}).limit(limit).toArray();
    } catch (error) {
      logger.error('Error finding all orders:', error.message);
      throw error;
    }
  }

  static async update(id, updateData) {
    try {
      const orderId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('orders').findOneAndUpdate(
        { _id: orderId },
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
      logger.error('Error updating order:', error.message);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const orderId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('orders').deleteOne({ _id: orderId });
      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Error deleting order:', error.message);
      throw error;
    }
  }

  static async updateStatus(id, status) {
    try {
      const orderId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('orders').findOneAndUpdate(
        { _id: orderId },
        {
          $set: {
            status,
            updatedAt: new Date(),
          },
        },
        { returnDocument: 'after' }
      );
      return result.value;
    } catch (error) {
      logger.error('Error updating order status:', error.message);
      throw error;
    }
  }
}

export default Order;
