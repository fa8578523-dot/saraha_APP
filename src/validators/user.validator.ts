import { body, param, query } from 'express-validator';

const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;
const STRONG_PASSWORD_OPTIONS = {
  minLength: 8,
  minLowercase: 1,
  minUppercase: 1,
  minNumbers: 1,
  minSymbols: 0,
};

export const updateProfileValidator = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('username')
    .optional()
    .trim()
    .toLowerCase()
    .matches(USERNAME_REGEX)
    .withMessage('Username must be 3-30 characters and contain only lowercase letters, numbers, or underscores'),
  body('bio')
    .optional({ values: 'null' })
    .custom((val) => val === null || (typeof val === 'string' && val.trim().length <= 300))
    .withMessage('Bio must be null or a string up to 300 characters'),
  body('allowMessages')
    .optional()
    .isBoolean()
    .withMessage('allowMessages must be a boolean')
    .toBoolean(),
];

export const changePasswordValidator = [
  body('currentPassword')
    .isString()
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('New password must be between 8 and 72 characters')
    .isStrongPassword(STRONG_PASSWORD_OPTIONS)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number')
    .custom((value, { req }) => {
      if (value === req.body?.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
];

export const publicProfileValidator = [
  param('username')
    .trim()
    .toLowerCase()
    .matches(USERNAME_REGEX)
    .withMessage('Invalid username format'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50')
    .toInt(),
];
