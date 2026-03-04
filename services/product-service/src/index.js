import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import productRoutes from './routes/productRoutes.js';
import { connectMongoDB } from '../../../shared/mongodb.js';
import { connectRedis } from '../../../shared/redis.js';
import { connectRabbitMQ } from '../../../shared/rabbitmq.js';
import { errorHandler, notFound } from '../../../shared/errorHandler.js';
import logger from '../../../shared/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.PRODUCT_SERVICE_PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'up',
    service: 'product-service',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/products', productRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Initialize service
const initializeService = async () => {
  try {
    await connectMongoDB();
    await connectRedis();
    await connectRabbitMQ();
    
    app.listen(PORT, () => {
      logger.info(`📦 Product Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to initialize Product Service:', error.message);
    process.exit(1);
  }
};

initializeService();

export default app;
