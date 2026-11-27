import { body, param, query } from 'express-validator';

const REPORT_REASONS = ['HARASSMENT', 'SPAM', 'HATE_SPEECH', 'INAPPROPRIATE', 'OTHER'] as const;
const REPORT_STATUSES = ['PENDING', 'REVIEWED', 'DISMISSED', 'ACTION_TAKEN'] as const;
const REVIEWABLE_STATUSES = ['REVIEWED', 'DISMISSED', 'ACTION_TAKEN'] as const;

export const createReportValidator = [
  param('messageId')
    .isUUID()
    .withMessage('Invalid message ID'),
  body('reason')
    .isIn(REPORT_REASONS)
    .withMessage(`reason must be one of: ${REPORT_REASONS.join(', ')}`),
  body('details')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('details must not exceed 500 characters'),
  body('blockSender')
    .optional()
    .isBoolean()
    .withMessage('blockSender must be a boolean')
    .toBoolean(),
];

export const listReportsValidator = [
  query('status')
    .optional()
    .isIn(REPORT_STATUSES)
    .withMessage(`status must be one of: ${REPORT_STATUSES.join(', ')}`),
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

export const reviewReportValidator = [
  param('id')
    .isUUID()
    .withMessage('Invalid report ID'),
  body('status')
    .isIn(REVIEWABLE_STATUSES)
    .withMessage(`status must be one of: ${REVIEWABLE_STATUSES.join(', ')}`),
];
