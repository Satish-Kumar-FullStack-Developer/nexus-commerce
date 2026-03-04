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
      // Validate required fields
      if (!paymentData.orderId || !paymentData.userId || !paymentData.amount) {
        throw new Error(`Missing required fields: orderId=${paymentData.orderId}, userId=${paymentData.userId}, amount=${paymentData.amount}`);
      }

      logger.info('Payment.create: Inserting payment into database', { orderId: paymentData.orderId, userId: paymentData.userId });

      const result = await getCollection('payments').insertOne({
        ...paymentData,
        status: PAYMENT_STATUS.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      if (!result.insertedId) {
        throw new Error('Failed to insert payment into database - no insertedId returned');
      }

      logger.info(`Payment.create: Inserted payment with _id: ${result.insertedId}`);

      const created = await this.findById(result.insertedId);
      
      if (!created) {
        throw new Error(`Failed to retrieve created payment from database using _id: ${result.insertedId}`);
      }

      logger.info(`Payment.create: Successfully created and retrieved payment with _id: ${created._id}`);
      return created;
    } catch (error) {
      logger.error('Error creating payment:', error.message);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      logger.info(`findById: Looking for payment with _id: ${paymentId}`);
      const payment = await getCollection('payments').findOne({ _id: paymentId });
      
      if (!payment) {
        logger.warn(`findById: No payment found with _id: ${paymentId}`);
      } else {
        logger.info(`findById: Found payment with _id: ${paymentId}`);
      }
      
      return payment;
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
      logger.info(`update: Starting update for paymentId: ${paymentId}`, { updateData });

      // First verify the document exists
      const existing = await getCollection('payments').findOne({ _id: paymentId });
      if (!existing) {
        throw new Error(`Cannot update: Payment not found with _id: ${paymentId}`);
      }
      logger.info(`update: Found existing payment, proceeding with update`);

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
      
      logger.info(`update: findOneAndUpdate returned`, { 
        resultPresent: !!result,
        valuePresent: result ? !!result.value : 'N/A',
      });

      // Fallback: if result.value is null, try fetching the document
      if (!result || !result.value) {
        logger.warn(`update: result.value is null, fetching document manually`);
        const updated = await this.findById(paymentId);
        if (!updated) {
          throw new Error(`update: Failed to update or retrieve payment with _id: ${paymentId}`);
        }
        return updated;
      }
      
      return result.value;
    } catch (error) {
      logger.error('Error updating payment:', error.message, error.stack);
      throw error;
    }
  }

  static async updateStatus(id, status) {
    try {
      const paymentId = typeof id === 'string' ? new ObjectId(id) : id;
      logger.info(`updateStatus: Starting update for paymentId: ${paymentId}, status: ${status}`);
      
      // First verify the document exists
      const existing = await getCollection('payments').findOne({ _id: paymentId });
      if (!existing) {
        throw new Error(`Cannot update: Payment not found with _id: ${paymentId}`);
      }
      logger.info(`updateStatus: Found existing payment, proceeding with update`);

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
      
      logger.info(`updateStatus: findOneAndUpdate returned result object`, { 
        resultPresent: !!result,
        valuePresent: result ? !!result.value : 'N/A',
      });

      // Fallback: if result.value is null, try fetching the document
      if (!result || !result.value) {
        logger.warn(`updateStatus: result.value is null, fetching document manually`);
        const updated = await this.findById(paymentId);
        if (!updated) {
          throw new Error(`updateStatus: Failed to update or retrieve payment with _id: ${paymentId}`);
        }
        return updated;
      }
      
      logger.info(`updateStatus: Successfully updated payment status to ${status}`);
      return result.value;
    } catch (error) {
      logger.error('Error updating payment status:', error.message, error.stack);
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
