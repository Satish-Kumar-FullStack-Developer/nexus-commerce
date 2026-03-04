import Redis from 'redis';
import logger from './logger.js';

let redisClient = null;
let isRedisAvailable = false;

// In-memory cache fallback for development
const inMemoryCache = new Map();

export const connectRedis = async () => {
  try {
    const client = Redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      db: process.env.REDIS_DB || 0,
      socket: {
        reconnectStrategy: (retries) => {
          // Stop retrying after 3 attempts (5 seconds total)
          if (retries > 3) {
            return new Error('Redis connection failed after 3 retries');
          }
          return retries * 1000;
        },
        connectTimeout: 5000,
      },
    });

    client.on('error', (err) => {
      logger.warn('⚠️  Redis unavailable:', err.message);
      isRedisAvailable = false;
    });
    
    client.on('connect', () => {
      logger.info('✅ Connected to Redis');
      isRedisAvailable = true;
    });

    await client.connect();
    redisClient = client;
    isRedisAvailable = true;
    return client;
  } catch (error) {
    logger.warn('⚠️  Redis not available, using in-memory cache instead');
    isRedisAvailable = false;
    return null;
  }
};

export const getRedisClient = () => {
  if (!redisClient || !isRedisAvailable) {
    return null;
  }
  return redisClient;
};

export const disconnectRedis = async () => {
  if (redisClient && isRedisAvailable) {
    try {
      await redisClient.quit();
      logger.info('Disconnected from Redis');
    } catch (error) {
      logger.warn('Error disconnecting from Redis:', error.message);
    }
    redisClient = null;
    isRedisAvailable = false;
  }
};

// Cache utility functions with fallback to in-memory
export const cacheGet = async (key) => {
  try {
    const client = getRedisClient();
    if (client) {
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    }
  } catch (error) {
    logger.warn('Redis get error:', error.message);
  }

  // Fallback to in-memory
  const cached = inMemoryCache.get(key);
  if (cached && cached.expiry > Date.now()) {
    return cached.value;
  }
  if (cached) {
    inMemoryCache.delete(key);
  }
  return null;
};

export const cacheSet = async (key, value, ttl = 3600) => {
  try {
    const client = getRedisClient();
    if (client) {
      if (ttl) {
        await client.setEx(key, ttl, JSON.stringify(value));
      } else {
        await client.set(key, JSON.stringify(value));
      }
      return;
    }
  } catch (error) {
    logger.warn('Redis set error:', error.message);
  }

  // Fallback to in-memory
  const expiry = ttl ? Date.now() + ttl * 1000 : null;
  inMemoryCache.set(key, { value, expiry });
};

export const cacheDelete = async (key) => {
  try {
    const client = getRedisClient();
    if (client) {
      await client.del(key);
      return;
    }
  } catch (error) {
    logger.warn('Redis delete error:', error.message);
  }

  // Fallback to in-memory
  inMemoryCache.delete(key);
};

export const cacheClear = async (pattern) => {
  try {
    const client = getRedisClient();
    if (client) {
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(keys);
      }
      return;
    }
  } catch (error) {
    logger.warn('Redis clear error:', error.message);
  }

  // Fallback to in-memory
  const regex = new RegExp(pattern.replace('*', '.*'));
  for (const key of inMemoryCache.keys()) {
    if (regex.test(key)) {
      inMemoryCache.delete(key);
    }
  }
};
