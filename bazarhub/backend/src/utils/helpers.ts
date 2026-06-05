import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import config from './env';
import prisma from '../config/database';
import { cache } from '../config/redis';

/**
 * JWT Token Utilities
 */
export const tokenUtils = {
  /**
   * Generate Access Token
   */
  generateAccessToken: (payload: {
    userId: string;
    email: string;
    phone: string;
    role: string;
  }): string => {
    return jwt.sign(payload, config.jwtAccessSecret, {
      expiresIn: config.jwtAccessExpiry,
    });
  },

  /**
   * Generate Refresh Token
   */
  generateRefreshToken: (userId: string): string => {
    return jwt.sign({ userId }, config.jwtRefreshSecret, {
      expiresIn: config.jwtRefreshExpiry,
    });
  },

  /**
   * Verify Token
   */
  verifyToken: <T>(token: string, secret: string): T => {
    return jwt.verify(token, secret) as T;
  },

  /**
   * Decode Token (without verification)
   */
  decodeToken: <T>(token: string): T | null => {
    return jwt.decode(token) as T | null;
  },
};

/**
 * Password Utilities
 */
export const passwordUtils = {
  /**
   * Hash Password
   */
  hashPassword: async (password: string): Promise<string> => {
    return bcrypt.hash(password, config.bcryptRounds);
  },

  /**
   * Compare Password
   */
  comparePassword: async (
    password: string,
    hashedPassword: string
  ): Promise<boolean> => {
    return bcrypt.compare(password, hashedPassword);
  },

  /**
   * Validate Password Strength
   */
  validatePasswordStrength: (password: string): {
    valid: boolean;
    errors: string[];
  } => {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[a-zA-Z]/.test(password)) {
      errors.push('Password must contain at least one letter');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },
};

/**
 * Device Fingerprint Utilities
 */
export const deviceUtils = {
  /**
   * Generate Device Fingerprint
   */
  generateFingerprint: (userAgent: string, ip: string, screen?: string): string => {
    const components = [userAgent, ip, screen || 'unknown'].join('|');
    return uuidv4(); // In production, use proper fingerprinting library
  },

  /**
   * Extract Device Info from User Agent
   */
  extractDeviceInfo: (userAgent: string): {
    deviceType: string;
    os: string;
    browser: string;
  } => {
    const ua = userAgent.toLowerCase();

    let deviceType = 'desktop';
    if (/mobile|android|iphone|ipad/i.test(ua)) {
      deviceType = 'mobile';
    } else if (/tablet|ipad/i.test(ua)) {
      deviceType = 'tablet';
    }

    let os = 'Unknown';
    if (/windows/i.test(ua)) {
      os = 'Windows';
    } else if (/macintosh|mac os x/i.test(ua)) {
      os = 'macOS';
    } else if (/linux/i.test(ua)) {
      os = 'Linux';
    } else if (/android/i.test(ua)) {
      os = 'Android';
    } else if (/ios|iphone|ipad/i.test(ua)) {
      os = 'iOS';
    }

    let browser = 'Unknown';
    if (/chrome|chromium/i.test(ua)) {
      browser = 'Chrome';
    } else if (/firefox/i.test(ua)) {
      browser = 'Firefox';
    } else if (/safari/i.test(ua)) {
      browser = 'Safari';
    } else if (/edge|edg/i.test(ua)) {
      browser = 'Edge';
    } else if (/msie|trident/i.test(ua)) {
      browser = 'Internet Explorer';
    }

    return { deviceType, os, browser };
  },
};

/**
 * Session Management
 */
export const sessionUtils = {
  /**
   * Create Session
   */
  createSession: async (
    userId: string,
    refreshToken: string,
    deviceId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> => {
    const expiresAt = new Date();
    const expiryParts = config.jwtRefreshExpiry.match(/(\d+)([dhms])/);
    
    if (expiryParts) {
      const value = parseInt(expiryParts[1]);
      const unit = expiryParts[2];
      
      switch (unit) {
        case 'd':
          expiresAt.setDate(expiresAt.getDate() + value);
          break;
        case 'h':
          expiresAt.setHours(expiresAt.getHours() + value);
          break;
        case 'm':
          expiresAt.setMinutes(expiresAt.getMinutes() + value);
          break;
        case 's':
          expiresAt.setSeconds(expiresAt.getSeconds() + value);
          break;
      }
    }

    await prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        deviceId,
        ipAddress,
        userAgent,
        expiresAt,
      },
    });

    // Cache session
    await cache.setUserSession(
      userId,
      refreshToken,
      config.jwtRefreshExpiry.includes('d') ? 7 * 24 * 60 * 60 : 60 * 60
    );
  },

  /**
   * Revoke Session
   */
  revokeSession: async (token: string): Promise<void> => {
    await prisma.refreshToken.updateMany({
      where: { token },
      data: { revokedAt: new Date() },
    });

    // Remove from cache
    const decoded = tokenUtils.verifyToken<{ userId: string }>(
      token,
      config.jwtRefreshSecret
    );
    await cache.del(`session:${decoded.userId}`);
  },

  /**
   * Revoke All Sessions for User
   */
  revokeAllSessions: async (userId: string): Promise<void> => {
    await prisma.refreshToken.updateMany({
      where: { userId },
      data: { revokedAt: new Date() },
    });

    await cache.del(`session:${userId}`);
  },

  /**
   * Validate Refresh Token
   */
  validateRefreshToken: async (token: string): Promise<boolean> => {
    try {
      const decoded = tokenUtils.verifyToken<{ userId: string }>(
        token,
        config.jwtRefreshSecret
      );

      const refreshToken = await prisma.refreshToken.findUnique({
        where: { token },
        select: { userId: true, expiresAt: true, revokedAt: true },
      });

      if (!refreshToken) return false;
      if (refreshToken.revokedAt) return false;
      if (refreshToken.expiresAt < new Date()) return false;
      if (refreshToken.userId !== decoded.userId) return false;

      return true;
    } catch {
      return false;
    }
  },
};

/**
 * OTP Utilities (for Phone Verification)
 */
export const otpUtils = {
  /**
   * Generate OTP
   */
  generateOTP: (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  /**
   * Cache OTP with expiry
   */
  cacheOTP: async (phone: string, otp: string, ttlSeconds: number = 300): Promise<void> => {
    await cache.set(`otp:${phone}`, otp, ttlSeconds);
  },

  /**
   * Verify OTP
   */
  verifyOTP: async (phone: string, otp: string): Promise<boolean> => {
    const cachedOtp = await cache.get<string>(`otp:${phone}`);
    
    if (!cachedOtp) return false;
    if (cachedOtp !== otp) return false;

    // Delete OTP after successful verification
    await cache.del(`otp:${phone}`);
    
    return true;
  },
};
