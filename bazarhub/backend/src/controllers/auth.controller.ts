import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { tokenUtils, passwordUtils, sessionUtils, otpUtils } from '../utils/helpers';
import { auditLogger } from '../config/logger';
import config from '../config/env';

/**
 * Register a new user
 */
export const register = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { email, phone, password, firstName, lastName } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { phone }],
    },
  });

  if (existingUser) {
    throw new AppError('User with this email or phone already exists', 409);
  }

  // Validate password strength
  const passwordValidation = passwordUtils.validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    throw new AppError(passwordValidation.errors.join(', '), 400);
  }

  // Hash password
  const passwordHash = await passwordUtils.hashPassword(password);

  // Create user
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      phone,
      passwordHash,
      role: 'GUEST',
      status: 'PENDING',
      profile: {
        create: {
          firstName,
          lastName,
          fullName: `${firstName} ${lastName}`,
        },
      },
    },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      profile: {
        select: {
          firstName: true,
          lastName: true,
          fullName: true,
        },
      },
    },
  });

  // Send verification email
  // TODO: Implement email sending

  auditLogger('USER_REGISTERED', user.id);

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email.',
    data: { user },
  });
};

/**
 * Login user
 */
export const login = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  // Find user
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      profile: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError('Invalid credentials', 401);
  }

  // Verify password
  const isPasswordValid = await passwordUtils.comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid credentials', 401);
  }

  // Check account status
  if (user.status !== 'ACTIVE') {
    throw new AppError('Account is not active', 403);
  }

  // Generate tokens
  const accessToken = tokenUtils.generateAccessToken({
    userId: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
  });

  const refreshToken = tokenUtils.generateRefreshToken(user.id);

  // Store refresh token
  await sessionUtils.createSession(
    user.id,
    refreshToken,
    req.headers['x-device-id'],
    req.ip,
    req.headers['user-agent']
  );

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  auditLogger('USER_LOGIN', user.id, { ip: req.ip });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profile: user.profile,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: config.jwtAccessExpiry,
      },
    },
  });
};

/**
 * Refresh access token
 */
export const refreshToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError('Refresh token required', 400);
  }

  // Validate refresh token
  const isValid = await sessionUtils.validateRefreshToken(refreshToken);
  if (!isValid) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  // Decode to get user info
  const decoded = tokenUtils.verifyToken<{ userId: string }>(
    refreshToken,
    config.jwtRefreshSecret
  );

  // Get user
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Generate new access token
  const newAccessToken = tokenUtils.generateAccessToken({
    userId: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
  });

  res.json({
    success: true,
    data: {
      accessToken: newAccessToken,
      expiresIn: config.jwtAccessExpiry,
    },
  });
};

/**
 * Logout user
 */
export const logout = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await sessionUtils.revokeSession(refreshToken);
  }

  res.json({
    success: true,
    message: 'Logout successful',
  });
};

/**
 * Logout from all devices
 */
export const logoutAll = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new AppError('Unauthorized', 401);
  }

  await sessionUtils.revokeAllSessions(req.user.id);

  auditLogger('LOGOUT_ALL', req.user.id);

  res.json({
    success: true,
    message: 'Logged out from all devices',
  });
};

/**
 * Get current user
 */
export const getCurrentUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new AppError('Unauthorized', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      profile: true,
      trustScore: true,
      nidVerification: {
        select: { status: true },
      },
    },
  });

  res.json({
    success: true,
    data: { user },
  });
};

/**
 * Forgot password
 */
export const forgotPassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { email } = req.body;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    // Don't reveal if user exists
    res.json({
      success: true,
      message: 'If the email exists, a reset link has been sent',
    });
    return;
  }

  // Generate reset token
  const resetToken = tokenUtils.generateAccessToken({
    userId: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
  });

  // TODO: Send email with reset token

  res.json({
    success: true,
    message: 'If the email exists, a reset link has been sent',
  });
};

/**
 * Reset password
 */
export const resetPassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { token, newPassword } = req.body;

  try {
    const decoded = tokenUtils.verifyToken<{ userId: string }>(token, config.jwtAccessSecret);

    const passwordValidation = passwordUtils.validatePasswordStrength(newPassword);
    if (!passwordValidation.valid) {
      throw new AppError(passwordValidation.errors.join(', '), 400);
    }

    const passwordHash = await passwordUtils.hashPassword(newPassword);

    await prisma.user.update({
      where: { id: decoded.userId },
      data: { passwordHash },
    });

    // Revoke all sessions
    await sessionUtils.revokeAllSessions(decoded.userId);

    res.json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    throw new AppError('Invalid or expired reset token', 400);
  }
};

/**
 * Verify email
 */
export const verifyEmail = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { token } = req.body;

  try {
    const decoded = tokenUtils.verifyToken<{ userId: string }>(token, config.jwtAccessSecret);

    await prisma.user.update({
      where: { id: decoded.userId },
      data: { emailVerifiedAt: new Date(), status: 'ACTIVE' },
    });

    res.json({
      success: true,
      message: 'Email verified successfully',
    });
  } catch (error) {
    throw new AppError('Invalid or expired verification token', 400);
  }
};

/**
 * Send OTP
 */
export const sendOTP = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { phone } = req.body;

  const otp = otpUtils.generateOTP();
  await otpUtils.cacheOTP(phone, otp);

  // TODO: Send SMS with OTP

  res.json({
    success: true,
    message: 'OTP sent successfully',
  });
};

/**
 * Verify OTP
 */
export const verifyOTP = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { phone, otp } = req.body;

  const isValid = await otpUtils.verifyOTP(phone, otp);

  if (!isValid) {
    throw new AppError('Invalid or expired OTP', 400);
  }

  res.json({
    success: true,
    message: 'OTP verified successfully',
  });
};
