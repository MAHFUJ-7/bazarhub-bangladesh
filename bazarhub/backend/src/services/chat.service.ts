import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import config from './env';
import prisma from '../config/database';
import logger from '../config/logger';

interface AuthSocket extends Socket {
  userId?: string;
}

/**
 * Initialize Socket.IO handlers
 */
export const initializeSocket = (io: SocketServer) => {
  // Authentication middleware for Socket.IO
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwtAccessSecret) as {
        userId: string;
      };

      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    logger.info(`User connected: ${socket.userId}`);

    // Join user's personal room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    // ============================================
    // CHAT EVENTS
    // ============================================

    socket.on('join_conversation', async ({ conversationId }) => {
      if (!socket.userId) return;

      // Verify user is participant in conversation
      const participant = await prisma.conversationParticipant.findFirst({
        where: {
          conversationId,
          userId: socket.userId,
        },
      });

      if (participant) {
        socket.join(`conversation:${conversationId}`);
        logger.info(`User ${socket.userId} joined conversation ${conversationId}`);
      }
    });

    socket.on('send_message', async ({ conversationId, content, messageType = 'TEXT' }) => {
      if (!socket.userId) return;

      try {
        // Create message in database
        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: socket.userId!,
            content,
            messageType,
          },
          include: {
            sender: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    firstName: true,
                    lastName: true,
                    avatar: true,
                  },
                },
              },
            },
          },
        });

        // Emit to conversation room
        io.to(`conversation:${conversationId}`).emit('new_message', {
          id: message.id,
          conversationId: message.conversationId,
          senderId: message.senderId,
          sender: message.sender,
          content: message.content,
          messageType: message.messageType,
          attachments: message.attachments,
          createdAt: message.createdAt,
        });

        // Update conversation last message
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { lastMessageAt: new Date() },
        });

        // Send notification to recipients
        const participants = await prisma.conversationParticipant.findMany({
          where: { conversationId },
          select: { userId: true },
        });

        participants.forEach((participant) => {
          if (participant.userId !== socket.userId) {
            io.to(`user:${participant.userId}`).emit('notification', {
              type: 'MESSAGE',
              title: 'New Message',
              message: content.substring(0, 100),
            });
          }
        });
      } catch (error) {
        logger.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('typing_start', ({ conversationId }) => {
      if (!socket.userId) return;
      socket.to(`conversation:${conversationId}`).emit('user_typing', {
        userId: socket.userId,
        conversationId,
      });
    });

    socket.on('typing_stop', ({ conversationId }) => {
      if (!socket.userId) return;
      socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
        userId: socket.userId,
        conversationId,
      });
    });

    socket.on('mark_read', async ({ conversationId }) => {
      if (!socket.userId) return;

      try {
        await prisma.conversationParticipant.updateMany({
          where: {
            conversationId,
            userId: socket.userId,
          },
          data: {
            unreadCount: 0,
            lastReadAt: new Date(),
          },
        });

        socket.to(`conversation:${conversationId}`).emit('messages_read', {
          conversationId,
          userId: socket.userId,
        });
      } catch (error) {
        logger.error('Error marking messages as read:', error);
      }
    });

    // ============================================
    // ORDER UPDATES
    // ============================================

    socket.on('join_order_updates', ({ orderId }) => {
      if (!socket.userId) return;
      socket.join(`order:${orderId}`);
    });

    // ============================================
    // NOTIFICATIONS
    // ============================================

    socket.on('join_notifications', () => {
      if (!socket.userId) return;
      socket.join(`notifications:${socket.userId}`);
    });

    // ============================================
    // DISCONNECT
    // ============================================

    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${socket.userId}`);
    });
  });

  logger.info('Socket.IO event handlers initialized');
};

/**
 * Emit notification to user
 */
export const emitNotification = (io: SocketServer, userId: string, notification: any) => {
  io.to(`user:${userId}`).emit('notification', notification);
};

/**
 * Emit order update
 */
export const emitOrderUpdate = (io: SocketServer, orderId: string, update: any) => {
  io.to(`order:${orderId}`).emit('order_update', update);
};
