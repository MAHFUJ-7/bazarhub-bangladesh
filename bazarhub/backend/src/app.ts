import express, { Application } from 'express';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import config from './config/env';
import logger from './config/logger';
import { errorHandler, notFoundHandler, securityHeaders, sanitizeInput, corsOptions } from './middleware/error';
import { httpLogger } from './config/logger';

// Import routes (will be created)
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';
import storeRoutes from './routes/store.routes';
import chatRoutes from './routes/chat.routes';
import adminRoutes from './routes/admin.routes';
import locationRoutes from './routes/location.routes';

/**
 * Create and configure Express Application
 */
export const createApp = (): Application => {
  const app = express();

  // ============================================
  // SECURITY MIDDLEWARE
  // ============================================
  
  // CORS configuration
  app.use(cors(corsOptions));
  
  // Security headers
  app.use(securityHeaders);
  
  // Rate limiting
  const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMaxRequests,
    message: {
      success: false,
      message: 'Too many requests, please try again later',
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
  
  app.use('/api', limiter);
  
  // Request sanitization
  app.use(sanitizeInput);

  // ============================================
  // BODY PARSING MIDDLEWARE
  // ============================================
  
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser(config.cookieSecret));
  app.use(compression());

  // ============================================
  // LOGGING
  // ============================================
  
  app.use(httpLogger);

  // ============================================
  // API ROUTES
  // ============================================
  
  const apiPrefix = config.apiPrefix;
  
  // Health check
  app.get('/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'BazarHub API is running',
      timestamp: new Date().toISOString(),
      environment: config.nodeEnv,
    });
  });
  
  // API version check
  app.get(`${apiPrefix}`, (req, res) => {
    res.status(200).json({
      success: true,
      message: 'BazarHub API v1',
      version: '1.0.0',
      documentation: '/api/v1/docs',
    });
  });
  
  // Mount routes
  app.use(`${apiPrefix}/auth`, authRoutes);
  app.use(`${apiPrefix}/users`, userRoutes);
  app.use(`${apiPrefix}/products`, productRoutes);
  app.use(`${apiPrefix}/orders`, orderRoutes);
  app.use(`${apiPrefix}/stores`, storeRoutes);
  app.use(`${apiPrefix}/chat`, chatRoutes);
  app.use(`${apiPrefix}/admin`, adminRoutes);
  app.use(`${apiPrefix}/location`, locationRoutes);

  // ============================================
  // ERROR HANDLING
  // ============================================
  
  // 404 handler
  app.use(notFoundHandler);
  
  // Global error handler
  app.use(errorHandler);

  return app;
};

export default createApp;
