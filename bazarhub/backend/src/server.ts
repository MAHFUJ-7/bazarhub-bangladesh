import http from 'http';
import { Server as SocketServer } from 'socket.io';
import config from './config/env';
import createApp from './app';
import prisma from './config/database';
import redis from './config/redis';
import logger from './config/logger';
import { initializeSocket } from './services/chat.service';

/**
 * Main Server Entry Point
 */
const startServer = async () => {
  try {
    // ============================================
    // DATABASE CONNECTION
    // ============================================
    
    await prisma.$connect();
    logger.info('Connected to PostgreSQL database');

    // ============================================
    // REDIS CONNECTION
    // ============================================
    
    redis.on('connect', () => {
      logger.info('Connected to Redis');
    });

    // ============================================
    // CREATE EXPRESS APP
    // ============================================
    
    const app = createApp();

    // ============================================
    // CREATE HTTP SERVER
    // ============================================
    
    const server = http.createServer(app);

    // ============================================
    // INITIALIZE SOCKET.IO
    // ============================================
    
    const io = new SocketServer(server, {
      cors: {
        origin: [config.frontendUrl, config.adminUrl],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // Initialize Socket.io handlers
    initializeSocket(io);
    logger.info('Socket.IO initialized');

    // ============================================
    // START SERVER
    // ============================================
    
    server.listen(config.port, () => {
      logger.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║              🛒 BAZARHUB BANGLADESH                       ║
║              Production-Ready Commerce API                ║
║                                                           ║
║   Server running on port ${config.port}                    ║
║   Environment: ${config.nodeEnv.padEnd(42)}║
║   API Prefix: ${config.apiPrefix.padEnd(43)}║
║                                                           ║
║   Frontend URL: ${config.frontendUrl.padEnd(41)}║
║   Admin URL: ${config.adminUrl.padEnd(44)}║
║                                                           ║
║   Database: Connected                                     ║
║   Redis: Connected                                        ║
║   Socket.IO: Ready                                        ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });

    // ============================================
    // GRACEFUL SHUTDOWN
    // ============================================
    
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received. Starting graceful shutdown...`);
      
      // Close HTTP server
      server.close(async () => {
        logger.info('HTTP server closed');
        
        // Disconnect Prisma
        await prisma.$disconnect();
        logger.info('Database connection closed');
        
        // Close Redis
        await redis.quit();
        logger.info('Redis connection closed');
        
        // Exit process
        process.exit(0);
      });
      
      // Force close after 30 seconds
      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      gracefulShutdown('UNHANDLED_REJECTION');
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();
