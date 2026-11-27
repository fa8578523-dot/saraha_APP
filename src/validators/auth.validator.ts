import { body } from 'express-validator';

const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;
const STRONG_PASSWORD_OPTIONS = {
  minLength: 8,
  minLowercase: 1,
  minUppercase: 1,
  minNumbers: 1,
  minSymbols: 0,
};

export const registerValidator = [
  body('username')
    .trim()
    .toLowerCase()
    .matches(USERNAME_REGEX)
    .withMessage('Username must be 3-30 characters and contain only lowercase letters, numbers, or underscores'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .isStrongPassword(STRONG_PASSWORD_OPTIONS)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
];

export const verifyEmailValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('code')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Verification code must be a 6-digit number'),
];

export const emailOnlyValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
];

export const loginValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),
];

export const resetPasswordValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('code')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Reset code must be a 6-digit number'),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('New password must be between 8 and 72 characters')
    .isStrongPassword(STRONG_PASSWORD_OPTIONS)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
];
