import { body, param, query } from 'express-validator';

const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;

export const sendMessageValidator = [
  param('username')
    .trim()
    .toLowerCase()
    .matches(USERNAME_REGEX)
    .withMessage('Invalid recipient username'),
  body('content')
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message content must be between 1 and 2000 characters'),
];

export const listInboxValidator = [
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
  query('isRead')
    .optional()
    .isBoolean()
    .withMessage('isRead must be true or false')
    .toBoolean(),
  query('isFavorite')
    .optional()
    .isBoolean()
    .withMessage('isFavorite must be true or false')
    .toBoolean(),
  query('replied')
    .optional()
    .isBoolean()
    .withMessage('replied must be true or false')
    .toBoolean(),
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('search query must be between 1 and 100 characters'),
];

export const messageIdParamValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid message ID'),
];

export const updateReadStatusValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid message ID'),
  body('isRead')
    .isBoolean()
    .withMessage('isRead must be a boolean')
    .toBoolean(),
];

export const updateFavoriteStatusValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid message ID'),
  body('isFavorite')
    .optional()
    .isBoolean()
    .withMessage('isFavorite must be a boolean')
    .toBoolean(),
];

export const replyMessageValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid message ID'),
  body('replyContent')
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Reply content must be between 1 and 2000 characters'),
  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean')
    .toBoolean(),
];

export const blockSenderValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid message ID'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Reason must not exceed 255 characters'),
];

export const listBlockedSendersValidator = [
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

export const unblockSenderValidator = [
  param('blockId')
    .isUUID()
    .withMessage('Invalid block record ID'),
];
