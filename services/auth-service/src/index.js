import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import { connectMongoDB } from '../../../shared/mongodb.js';
import { connectRabbitMQ } from '../../../shared/rabbitmq.js';
import { errorHandler, notFound } from '../../../shared/errorHandler.js';
import logger from '../../../shared/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.AUTH_SERVICE_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'up',
    service: 'auth-service',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server with database connection
const startServer = async () => {
  try {
    await connectMongoDB();
    await connectRabbitMQ();
    
    app.listen(PORT, () => {
      logger.info(`🔐 Auth Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start Auth Service:', error.message);
    process.exit(1);
  }
};

startServer();

export default app;
