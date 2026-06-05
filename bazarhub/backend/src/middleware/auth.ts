import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from './env';
import prisma from '../config/database';
import { UserRole, AccountStatus } from '@prisma/client';
import { AppError } from '../utils/errors';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    phone: string;
    role: UserRole;
  };
}

/**
 * JWT Authentication Middleware
 * Verifies access token and attaches user to request
 */
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Unauthorized: No token provided', 401);
    }
    
    const token = authHeader.split(' ')[1];
    
    // Verify token
    const decoded = jwt.verify(token, config.jwtAccessSecret) as {
      userId: string;
      email: string;
      phone: string;
      role: UserRole;
    };
    
    // Check if user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        phone: true,
        role: true,
        status: true,
      },
    });
    
    if (!user) {
      throw new AppError('Unauthorized: User not found', 401);
    }
    
    if (user.status !== AccountStatus.ACTIVE) {
      throw new AppError('Unauthorized: Account is not active', 403);
    }
    
    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };
    
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Unauthorized: Invalid token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Unauthorized: Token expired', 401));
    } else {
      next(error);
    }
  }
};

/**
 * Role-based Authorization Middleware
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Unauthorized: Authentication required', 401);
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        'Forbidden: Insufficient permissions',
        403
      );
    }
    
    next();
  };
};

/**
 * Verification Status Middleware
 * Ensures user is verified before accessing certain routes
 */
export const requireVerification = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized: Authentication required', 401);
    }
    
    const verification = await prisma.nIDVerification.findUnique({
      where: { userId: req.user.id },
      select: { status: true },
    });
    
    if (!verification || verification.status !== 'APPROVED') {
      throw new AppError(
        'Verification required: Please complete NID verification to continue',
        403
      );
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional Authentication
 * Attaches user to request if token is present, but doesn't require it
 */
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      
      try {
        const decoded = jwt.verify(token, config.jwtAccessSecret) as {
          userId: string;
        };
        
        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            email: true,
            phone: true,
            role: true,
            status: true,
          },
        });
        
        if (user && user.status === AccountStatus.ACTIVE) {
          req.user = {
            id: user.id,
            email: user.email,
            phone: user.phone,
            role: user.role,
          };
        }
      } catch {
        // Token invalid or expired, continue without user
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

/**
 * Rate Limit by User ID
 */
export const rateLimitByUser = (maxRequests: number, windowMs: number) => {
  const requestCounts = new Map<string, { count: number; resetTime: number }>();
  
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const userId = req.user?.id || req.ip;
    const now = Date.now();
    
    const userRate = requestCounts.get(userId);
    
    if (!userRate || now > userRate.resetTime) {
      requestCounts.set(userId, {
        count: 1,
        resetTime: now + windowMs,
      });
      next();
    } else if (userRate.count < maxRequests) {
      userRate.count++;
      next();
    } else {
      res.set('Retry-After', Math.ceil((userRate.resetTime - now) / 1000).toString());
      throw new AppError('Too many requests, please try again later', 429);
    }
  };
};
