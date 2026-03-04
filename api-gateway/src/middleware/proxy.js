import axios from 'axios';
import logger from '../../../shared/logger.js';

const SERVICE_URLS = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  product: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
  order: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
  payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004',
};

/**
 * Rate limiting middleware using simple in-memory store
 * In production, use Redis for distributed rate limiting
 */
export const createRateLimiter = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const store = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress;
    const now = Date.now();

    if (!store.has(key)) {
      store.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const record = store.get(key);

    if (now > record.resetTime) {
      store.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    record.count++;

    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests, please try again later',
      });
    }

    next();
  };
};

/**
 * Proxy request to a service
 */
export const proxyRequest = async (req, res, serviceUrl, path) => {
  try {
    const config = {
      method: req.method,
      url: `${serviceUrl}${path}`,
      data: req.body,
      headers: {
        ...req.headers,
        'X-Forwarded-For': req.ip || req.socket.remoteAddress,
        'X-Forwarded-Proto': req.protocol,
      },
      validateStatus: () => true, // Don't throw on any status code
    };

    const response = await axios(config);

    // Forward headers
    Object.keys(response.headers).forEach((key) => {
      if (!['content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) {
        res.setHeader(key, response.headers[key]);
      }
    });

    res.status(response.status).json(response.data);
  } catch (error) {
    logger.error(`Proxy error for ${serviceUrl}${path}:`, error.message);
    res.status(503).json({
      success: false,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Service temporarily unavailable',
    });
  }
};

/**
 * Health check middleware for services
 */
export const checkServiceHealth = async (serviceName, serviceUrl) => {
  try {
    const response = await axios.get(`${serviceUrl}/health`, { timeout: 5000 });
    return response.status === 200;
  } catch (error) {
    logger.warn(`${serviceName} health check failed: ${error.message}`);
    return false;
  }
};

/**
 * Get all service health status
 */
export const getHealthStatus = async () => {
  const status = {};

  for (const [service, url] of Object.entries(SERVICE_URLS)) {
    status[service] = await checkServiceHealth(service, url);
  }

  return status;
};
