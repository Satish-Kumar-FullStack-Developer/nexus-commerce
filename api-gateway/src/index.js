import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/apiRoutes.js';
import { createRateLimiter, getHealthStatus } from './middleware/proxy.js';
import { errorHandler, notFound } from '../../shared/errorHandler.js';
import logger from '../../shared/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.GATEWAY_PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use(createRateLimiter(100, 15 * 60 * 1000)); // 100 requests per 15 minutes

// Request logging
app.use((req, res, next) => {
  logger.info(`[GATEWAY] ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  const servicesHealth = await getHealthStatus();
  const allHealthy = Object.values(servicesHealth).every((status) => status);

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'up' : 'degraded',
    service: 'api-gateway',
    services: servicesHealth,
    timestamp: new Date().toISOString(),
  });
});

// API Documentation
app.get('/', (req, res) => {
  res.json({
    message: '🚀 NexusCommerce API Gateway',
    version: '1.0.0',
    description: 'Microservices-based Order System',
    baseUrl: `http://localhost:${PORT}`,
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      orders: '/api/orders',
      payments: '/api/payments',
    },
    documentation: 'See README.md for detailed API documentation',
  });
});

// API Routes
app.use('/api', apiRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`🚀 API Gateway running on port ${PORT}`);
  logger.info(`📚 API Documentation: http://localhost:${PORT}`);
});

export default app;
