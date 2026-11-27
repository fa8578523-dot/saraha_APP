import type { Request, Response } from 'express';
import { config } from '../config/index.js';
import { authService } from '../services/auth.service.js';
import { sendCreated, sendSuccess } from '../utils/api-response.util.js';
import { clearAuthCookies, setAuthCookies } from '../utils/cookie.util.js';

export class AuthController {
  async register(req: Request, res: Response) {
    const data = req.validatedData as {
      username: string;
      email: string;
      password: string;
      fullName: string;
    };

    const user = await authService.register(data);
    return sendCreated(res, 'Registration successful. Please check your email for the 6-digit verification code.', {
      user,
    });
  }

  async verifyEmail(req: Request, res: Response) {
    const data = req.validatedData as { email: string; code: string };
    const { user, tokens } = await authService.verifyEmail(data);

    setAuthCookies(res, tokens);
    return sendSuccess(res, {
      message: 'Email verified successfully',
      data: { user },
    });
  }

  async resendOtp(req: Request, res: Response) {
    const data = req.validatedData as { email: string };
    await authService.resendVerificationOtp(data);

    return sendSuccess(res, {
      message: 'If your account is pending verification, a new 6-digit code has been sent.',
      data: null,
    });
  }

  async login(req: Request, res: Response) {
    const data = req.validatedData as { email: string; password: string };
    const { user, tokens } = await authService.login(data);

    setAuthCookies(res, tokens);
    return sendSuccess(res, {
      message: 'Logged in successfully',
      data: { user },
    });
  }

  async refresh(req: Request, res: Response) {
    const refreshTokenCookie = req.cookies?.[config.security.cookies.refreshCookieName] as string | undefined;

    try {
      const tokens = await authService.refreshTokens(refreshTokenCookie);
      setAuthCookies(res, tokens);

      return sendSuccess(res, {
        message: 'Session refreshed successfully',
        data: null,
      });
    } catch (err) {
      clearAuthCookies(res);
      throw err;
    }
  }

  async logout(_req: Request, res: Response) {
    clearAuthCookies(res);
    return sendSuccess(res, {
      message: 'Logged out successfully',
      data: null,
    });
  }

  async logoutAll(req: Request, res: Response) {
    await authService.logoutAll(req.user!.id);
    clearAuthCookies(res);

    return sendSuccess(res, {
      message: 'Logged out from all devices successfully',
      data: null,
    });
  }

  async forgotPassword(req: Request, res: Response) {
    const data = req.validatedData as { email: string };
    await authService.forgotPassword(data);

    return sendSuccess(res, {
      message: 'If an account exists with this email, a password reset code has been sent.',
      data: null,
    });
  }

  async resetPassword(req: Request, res: Response) {
    const data = req.validatedData as { email: string; code: string; newPassword: string };
    await authService.resetPassword(data);
    clearAuthCookies(res);

    return sendSuccess(res, {
      message: 'Password reset successful. Please log in with your new password.',
      data: null,
    });
  }
}

export const authController = new AuthController();
