import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authLimiter, otpLimiter } from '../middlewares/rate-limit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  emailOnlyValidator,
  loginValidator,
  registerValidator,
  resetPasswordValidator,
  verifyEmailValidator,
} from '../validators/auth.validator.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter,
  registerValidator,
  validate,
  authController.register.bind(authController),
);

authRouter.post(
  '/verify-email',
  authLimiter,
  verifyEmailValidator,
  validate,
  authController.verifyEmail.bind(authController),
);

authRouter.post(
  '/resend-otp',
  otpLimiter,
  emailOnlyValidator,
  validate,
  authController.resendOtp.bind(authController),
);

authRouter.post(
  '/login',
  authLimiter,
  loginValidator,
  validate,
  authController.login.bind(authController),
);

authRouter.post('/refresh', authLimiter, authController.refresh.bind(authController));

authRouter.post('/logout', authController.logout.bind(authController));

authRouter.post('/logout-all', authenticate, authController.logoutAll.bind(authController));

authRouter.post(
  '/forgot-password',
  otpLimiter,
  emailOnlyValidator,
  validate,
  authController.forgotPassword.bind(authController),
);

authRouter.post(
  '/reset-password',
  authLimiter,
  resetPasswordValidator,
  validate,
  authController.resetPassword.bind(authController),
);
