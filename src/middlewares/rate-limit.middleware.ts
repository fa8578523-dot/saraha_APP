import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { AppError } from '../utils/app-error.util.js';

function createLimiter(windowMs: number, max: number, message: string) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, _res, next) {
      next(AppError.tooManyRequests(message));
    },
  });
}

const { rateLimits } = config.security;

export const globalLimiter = createLimiter(
  rateLimits.global.windowMs,
  rateLimits.global.max,
  'Too many requests from this IP, please try again in 15 minutes',
);

export const authLimiter = createLimiter(
  rateLimits.auth.windowMs,
  rateLimits.auth.max,
  'Too many authentication attempts, please try again in 15 minutes',
);

export const otpLimiter = createLimiter(
  rateLimits.otp.windowMs,
  rateLimits.otp.max,
  'Too many OTP requests, please wait before requesting another code',
);

export const sendMessageLimiter = createLimiter(
  rateLimits.sendMessage.windowMs,
  rateLimits.sendMessage.max,
  'You are sending messages too quickly, please wait a few minutes',
);
