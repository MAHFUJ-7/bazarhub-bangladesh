import winston from 'winston';
import path from 'path';
import config from './env';

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.printf(({ level, message, timestamp, stack }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${stack || message}`;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: config.logLevel,
  format: logFormat,
  transports: [
    // Console transport
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      ),
    }),
    
    // File transport for errors
    new winston.transports.File({
      filename: path.join(config.logFilePath, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // File transport for all logs
    new winston.transports.File({
      filename: path.join(config.logFilePath, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// Create HTTP request logger middleware
export const httpLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, url, headers } = req;
    const { statusCode } = res;
    
    logger.info('HTTP Request', {
      method,
      url,
      statusCode,
      duration: `${duration}ms`,
      userAgent: headers['user-agent'],
      ip: req.ip || req.connection.remoteAddress,
    });
  });
  
  next();
};

// Error logger utility
export const errorLogger = (error: Error, context?: string) => {
  logger.error(error.message, {
    stack: error.stack,
    context,
  });
};

// Audit logger for security events
export const auditLogger = (action: string, userId: string, details?: any) => {
  logger.info('AUDIT', {
    action,
    userId,
    details,
    timestamp: new Date().toISOString(),
  });
};

// Fraud detection logger
export const fraudLogger = (type: string, userId: string, riskScore: number, evidence?: any) => {
  logger.warn('FRAUD_DETECTED', {
    type,
    userId,
    riskScore,
    evidence,
    timestamp: new Date().toISOString(),
  });
};

export default logger;
