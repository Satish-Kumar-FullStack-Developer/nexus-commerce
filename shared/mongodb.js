import { MongoClient, ObjectId } from 'mongodb';
import logger from './logger.js';

let mongoClient = null;
let db = null;

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'nexuscommerce';

/**
 * Connect to MongoDB and initialize collections
 * Follows Repository pattern for clean data access
 */
export const connectMongoDB = async () => {
  try {
    mongoClient = new MongoClient(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      retryWrites: true,
    });

    await mongoClient.connect();
    db = mongoClient.db(DB_NAME);

    // Verify connection
    await db.admin().ping();
    logger.info('✅ Connected to MongoDB');

    // Initialize collections with indexes
    await initializeCollections();

    return db;
  } catch (error) {
    logger.error('❌ MongoDB connection error:', error.message);
    throw error;
  }
};

/**
 * Initialize collections and create indexes
 * Ensures database schema consistency
 */
const initializeCollections = async () => {
  try {
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);

    // Users collection
    if (!collectionNames.includes('users')) {
      await db.createCollection('users');
      await db.collection('users').createIndex({ email: 1 }, { unique: true });
      logger.info('📦 Created users collection');
    }

    // Products collection
    if (!collectionNames.includes('products')) {
      await db.createCollection('products');
      await db.collection('products').createIndex({ sku: 1 }, { unique: true });
      await db.collection('products').createIndex({ category: 1 });
      await db.collection('products').createIndex({ createdBy: 1 });
      logger.info('📦 Created products collection');
    }

    // Orders collection
    if (!collectionNames.includes('orders')) {
      await db.createCollection('orders');
      await db.collection('orders').createIndex({ userId: 1 });
      await db.collection('orders').createIndex({ status: 1 });
      await db.collection('orders').createIndex({ createdAt: 1 });
      logger.info('📦 Created orders collection');
    }

    // Payments collection
    if (!collectionNames.includes('payments')) {
      await db.createCollection('payments');
      await db.collection('payments').createIndex({ orderId: 1 });
      await db.collection('payments').createIndex({ userId: 1 });
      await db.collection('payments').createIndex({ status: 1 });
      logger.info('📦 Created payments collection');
    }
  } catch (error) {
    logger.warn('Collection initialization warning:', error.message);
  }
};

/**
 * Get database instance
 * Use this to access MongoDB collections
 */
export const getDB = () => {
  if (!db) {
    throw new Error('Database not connected. Call connectMongoDB first.');
  }
  return db;
};

/**
 * Get a specific collection
 * Factory method for cleaner code
 */
export const getCollection = (collectionName) => {
  return getDB().collection(collectionName);
};

/**
 * Disconnect from MongoDB
 */
export const disconnectMongoDB = async () => {
  try {
    if (mongoClient) {
      await mongoClient.close();
      logger.info('✅ Disconnected from MongoDB');
      mongoClient = null;
      db = null;
    }
  } catch (error) {
    logger.error('Error disconnecting from MongoDB:', error.message);
  }
};

export { ObjectId };
