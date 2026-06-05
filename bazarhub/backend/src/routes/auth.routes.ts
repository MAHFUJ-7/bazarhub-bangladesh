import { Router } from 'express';
import { asyncHandler } from '../middleware/error';
import { validate } from '../utils/validation';
import * as authController from '../controllers/auth.controller';
import { rules } from '../utils/validation';

const router = Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  validate([
    ...rules.email,
    ...rules.password,
    ...rules.phone,
  ]),
  asyncHandler(authController.register)
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  validate([
    ...rules.email,
    [{ body: () => undefined }], // Placeholder for password validation
  ]),
  asyncHandler(authController.login)
);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', asyncHandler(authController.refreshToken));

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', asyncHandler(authController.logout));

/**
 * @route   POST /api/v1/auth/logout-all
 * @desc    Logout from all devices
 * @access  Private
 */
router.post('/logout-all', asyncHandler(authController.logoutAll));

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', asyncHandler(authController.getCurrentUser));

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 */
router.post(
  '/forgot-password',
  validate([...rules.email]),
  asyncHandler(authController.forgotPassword)
);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password with token
 * @access  Public
 */
router.post('/reset-password', asyncHandler(authController.resetPassword));

/**
 * @route   POST /api/v1/auth/verify-email
 * @desc    Verify email address
 * @access  Public
 */
router.post('/verify-email', asyncHandler(authController.verifyEmail));

/**
 * @route   POST /api/v1/auth/send-otp
 * @desc    Send OTP to phone
 * @access  Public
 */
router.post('/send-otp', asyncHandler(authController.sendOTP));

/**
 * @route   POST /api/v1/auth/verify-otp
 * @desc    Verify OTP
 * @access  Public
 */
router.post('/verify-otp', asyncHandler(authController.verifyOTP));

export default router;
