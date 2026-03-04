import amqp from 'amqplib';
import logger from './logger.js';

let connection = null;
let channel = null;
let isRabbitMQAvailable = false;

// In-memory event bus fallback for development
const eventBus = new Map();

export const connectRabbitMQ = async () => {
  try {
    const url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
    
    // Set timeout for connection attempt
    const connectPromise = amqp.connect(url);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('RabbitMQ connection timeout')), 5000)
    );
    
    connection = await Promise.race([connectPromise, timeoutPromise]);
    channel = await connection.createChannel();

    connection.on('error', (err) => {
      logger.warn('⚠️  RabbitMQ unavailable:', err.message);
      isRabbitMQAvailable = false;
      connection = null;
      channel = null;
    });

    logger.info('✅ Connected to RabbitMQ');
    isRabbitMQAvailable = true;
    return channel;
  } catch (error) {
    logger.warn('⚠️  RabbitMQ not available, using in-memory event bus instead');
    isRabbitMQAvailable = false;
    return null;
  }
};

export const getChannel = () => {
  if (!channel || !isRabbitMQAvailable) {
    return null;
  }
  return channel;
};

export const disconnectRabbitMQ = async () => {
  if (channel && isRabbitMQAvailable) {
    try {
      await channel.close();
    } catch (error) {
      logger.warn('Error closing channel:', error.message);
    }
  }
  if (connection && isRabbitMQAvailable) {
    try {
      await connection.close();
      logger.info('Disconnected from RabbitMQ');
    } catch (error) {
      logger.warn('Error closing connection:', error.message);
    }
  }
  connection = null;
  channel = null;
  isRabbitMQAvailable = false;
};

export const publishEvent = async (exchangeName, routingKey, message) => {
  try {
    const ch = getChannel();
    if (ch) {
      await ch.assertExchange(exchangeName, 'topic', { durable: true });
      ch.publish(exchangeName, routingKey, Buffer.from(JSON.stringify(message)), {
        persistent: true,
      });
      logger.info(`📤 Event published to ${exchangeName}:${routingKey}`);
      return;
    }
  } catch (error) {
    logger.warn('RabbitMQ publish error:', error.message);
  }

  // Fallback to in-memory
  const key = `${exchangeName}:${routingKey}`;
  const subscribers = eventBus.get(key) || [];
  logger.info(`📤 Event published to in-memory bus: ${key}`);
  
  // Trigger all subscribers asynchronously
  subscribers.forEach(handler => {
    setImmediate(() => {
      handler(message).catch(err => logger.error('Event handler error:', err));
    });
  });
};

export const subscribeToEvent = async (exchangeName, queueName, routingKey, handler) => {
  try {
    const ch = getChannel();
    if (ch) {
      // Assert exchange
      await ch.assertExchange(exchangeName, 'topic', { durable: true });
      
      // Assert queue
      const q = await ch.assertQueue(queueName, { durable: true });
      
      // Bind queue to exchange
      await ch.bindQueue(q.queue, exchangeName, routingKey);
      
      // Consume messages
      await ch.consume(q.queue, async (msg) => {
        if (msg) {
          try {
            const content = JSON.parse(msg.content.toString());
            logger.info(`📥 Message received on ${queueName}:`, content);
            await handler(content);
            ch.ack(msg);
          } catch (error) {
            logger.error(`Error processing message on ${queueName}:`, error);
            ch.nack(msg, false, false); // nack without requeue
          }
        }
      });
      
      logger.info(`✅ Subscribed to ${exchangeName}:${routingKey}`);
      return;
    }
  } catch (error) {
    logger.warn('RabbitMQ subscription error:', error.message);
  }

  // Fallback to in-memory
  const key = `${exchangeName}:${routingKey}`;
  const subscribers = eventBus.get(key) || [];
  subscribers.push(handler);
  eventBus.set(key, subscribers);
  logger.info(`✅ Subscribed to in-memory event: ${key}`);
};
