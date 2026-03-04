import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import orderRoutes from './routes/orderRoutes.js';
import orderService from './services/OrderService.js';
import { connectMongoDB } from '../../../shared/mongodb.js';
import {
  connectRabbitMQ,
  subscribeToEvent,
} from '../../../shared/rabbitmq.js';
import { connectRedis } from '../../../shared/redis.js';
import { errorHandler, notFound } from '../../../shared/errorHandler.js';
import logger from '../../../shared/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.ORDER_SERVICE_PORT || 3003;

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
    service: 'order-service',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/orders', orderRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Initialize service
const initializeService = async () => {
  try {
    await connectMongoDB();
    await connectRedis();
    await connectRabbitMQ();

    // Subscribe to payment events
    await subscribeToEvent('payments', 'payment-success-queue', 'payment.success', 
      (message) => orderService.handlePaymentSuccess(message)
    );

    await subscribeToEvent('payments', 'payment-failed-queue', 'payment.failed',
      (message) => orderService.handlePaymentFailed(message)
    );

    app.listen(PORT, () => {
      logger.info(`📋 Order Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to initialize Order Service:', error.message);
    process.exit(1);
  }
};

initializeService();

export default app;
