import pino from 'pino';
import pinoPretty from 'pino-pretty';

const logLevel = process.env.LOG_LEVEL || 'info';

const logger = pino(
  {
    level: logLevel,
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  }
);

export default logger;
