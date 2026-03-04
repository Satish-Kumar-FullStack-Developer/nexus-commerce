import { getCollection, ObjectId } from '../../../../shared/mongodb.js';
import logger from '../../../../shared/logger.js';

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SUCCESS: 'success',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
};

/**
 * Payment Repository Pattern
 * Handles all payment database operations
 * Async-first approach for MongoDB
 */
class Payment {
  static async create(paymentData) {
    try {
      const result = await getCollection('payments').insertOne({
        ...paymentData,
        status: PAYMENT_STATUS.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return await this.findById(result.insertedId);
    } catch (error) {
      logger.error('Error creating payment:', error.message);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      return await getCollection('payments').findOne({ _id: paymentId });
    } catch (error) {
      logger.error('Error finding payment:', error.message);
      throw error;
    }
  }

  static async findByOrderId(orderId) {
    try {
      return await getCollection('payments').findOne({ orderId });
    } catch (error) {
      logger.error('Error finding payment by order:', error.message);
      throw error;
    }
  }

  static async findByUserId(userId) {
    try {
      return await getCollection('payments').find({ userId }).toArray();
    } catch (error) {
      logger.error('Error finding payments by user:', error.message);
      throw error;
    }
  }

  static async findAll(limit = 100) {
    try {
      return await getCollection('payments').find({}).limit(limit).toArray();
    } catch (error) {
      logger.error('Error finding all payments:', error.message);
      throw error;
    }
  }

  static async update(id, updateData) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('payments').findOneAndUpdate(
        { _id: paymentId },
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
      logger.error('Error updating payment:', error.message);
      throw error;
    }
  }

  static async updateStatus(id, status) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('payments').findOneAndUpdate(
        { _id: paymentId },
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
      logger.error('Error updating payment status:', error.message);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('payments').deleteOne({ _id: paymentId });
      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Error deleting payment:', error.message);
      throw error;
    }
  }
}

export default Payment;
