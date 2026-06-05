import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import { ValidationError } from './errors';

/**
 * Validation Middleware
 * Runs express-validator validations and formats errors
 */
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Run all validations
    await Promise.all(validations.map((validation) => validation.run(req)));

    // Get validation results
    const errors = validationResult(req);

    if (errors.isEmpty()) {
      return next();
    }

    // Format errors
    const formattedErrors: Record<string, string[]> = {};

    errors.array().forEach((error: any) => {
      const field = error.path;
      if (!formattedErrors[field]) {
        formattedErrors[field] = [];
      }
      formattedErrors[field].push(error.msg);
    });

    throw new ValidationError(formattedErrors);
  };
};

/**
 * Common Validation Rules
 */
export const rules = {
  email: [
    require('express-validator').body('email')
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address')
      .normalizeEmail(),
  ],

  password: [
    require('express-validator').body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/\d/)
      .withMessage('Password must contain at least one number')
      .matches(/[a-zA-Z]/)
      .withMessage('Password must contain at least one letter'),
  ],

  phone: [
    require('express-validator').body('phone')
      .trim()
      .matches(/^(\+88|0088)?(01){1}[3-9]{1}\d{8}$/)
      .withMessage('Please provide a valid Bangladeshi phone number'),
  ],

  nidNumber: [
    require('express-validator').body('nidNumber')
      .trim()
      .matches(/^\d{10}|\d{17}$/)
      .withMessage('NID number must be 10 or 17 digits'),
  ],

  pagination: [
    require('express-validator').query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    require('express-validator').query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ],

  productId: [
    require('express-validator').param('id')
      .trim()
      .notEmpty()
      .withMessage('Product ID is required')
      .isUUID()
      .withMessage('Invalid product ID format'),
  ],

  orderId: [
    require('express-validator').param('id')
      .trim()
      .notEmpty()
      .withMessage('Order ID is required')
      .isUUID()
      .withMessage('Invalid order ID format'),
  ],

  storeId: [
    require('express-validator').param('id')
      .trim()
      .notEmpty()
      .withMessage('Store ID is required')
      .isUUID()
      .withMessage('Invalid store ID format'),
  ],

  reviewRating: [
    require('express-validator').body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5 stars'),
  ],

  price: [
    require('express-validator').body('price')
      .isFloat({ min: 0 })
      .withMessage('Price must be a positive number'),
  ],

  stock: [
    require('express-validator').body('stock')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Stock must be a non-negative integer'),
  ],
};

/**
 * Sanitization Helpers
 */
export const sanitize = {
  trimFields: (...fields: string[]): ValidationChain[] => {
    return fields.map((field) =>
      require('express-validator').body(field).optional().trim()
    );
  },

  escapeHTML: (...fields: string[]): ValidationChain[] => {
    return fields.map((field) =>
      require('express-validator').body(field).optional().escape()
    );
  },

  toLowerCase: (...fields: string[]): ValidationChain[] => {
    return fields.map((field) =>
      require('express-validator').body(field).optional().toLowerCase()
    );
  },
};
