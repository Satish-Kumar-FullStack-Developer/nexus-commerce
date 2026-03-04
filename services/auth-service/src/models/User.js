import { getCollection, ObjectId } from '../../../../shared/mongodb.js';
import logger from '../../../../shared/logger.js';

/**
 * User Repository Pattern
 * Handles all user database operations
 * Async-first approach for MongoDB
 */
class User {
  static async findByEmail(email) {
    try {
      const user = await getCollection('users').findOne({ email });
      return user;
    } catch (error) {
      logger.error('Error finding user by email:', error.message);
      throw error;
    }
  }

  static async findById(id) {
    try {
      // Handle both string IDs and ObjectIds
      const userId = typeof id === 'string' ? new ObjectId(id) : id;
      const user = await getCollection('users').findOne({ _id: userId });
      return user;
    } catch (error) {
      logger.error('Error finding user by ID:', error.message);
      throw error;
    }
  }

  static async create(userData) {
    try {
      const result = await getCollection('users').insertOne({
        ...userData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      
      return await this.findById(result.insertedId);
    } catch (error) {
      logger.error('Error creating user:', error.message);
      throw error;
    }
  }

  static async update(id, updateData) {
    try {
      const userId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('users').findOneAndUpdate(
        { _id: userId },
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
      logger.error('Error updating user:', error.message);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const userId = typeof id === 'string' ? new ObjectId(id) : id;
      const result = await getCollection('users').deleteOne({ _id: userId });
      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Error deleting user:', error.message);
      throw error;
    }
  }
}

export default User;
