import type { Request, Response } from 'express';
import { userService } from '../services/user.service.js';
import { sendSuccess } from '../utils/api-response.util.js';
import { clearAuthCookies, setAuthCookies } from '../utils/cookie.util.js';

export class UserController {
  async getMe(req: Request, res: Response) {
    const result = await userService.getMyProfile(req.user!.id);
    return sendSuccess(res, {
      message: 'Profile retrieved successfully',
      data: result,
    });
  }

  async updateMe(req: Request, res: Response) {
    const data = req.validatedData as {
      fullName?: string;
      username?: string;
      bio?: string | null;
      allowMessages?: boolean;
    };

    const user = await userService.updateProfile(req.user!.id, data);
    return sendSuccess(res, {
      message: 'Profile updated successfully',
      data: { user },
    });
  }

  async changePassword(req: Request, res: Response) {
    const data = req.validatedData as {
      currentPassword: string;
      newPassword: string;
    };

    const freshTokens = await userService.changePassword(req.user!.id, data);
    setAuthCookies(res, freshTokens);

    return sendSuccess(res, {
      message: 'Password updated successfully. Other active sessions have been signed out.',
      data: null,
    });
  }

  async uploadAvatar(req: Request, res: Response) {
    const user = await userService.uploadAvatar(req.user!.id, req.file);
    return sendSuccess(res, {
      message: 'Avatar uploaded successfully',
      data: { user },
    });
  }

  async removeAvatar(req: Request, res: Response) {
    const user = await userService.removeAvatar(req.user!.id);
    return sendSuccess(res, {
      message: 'Avatar removed successfully',
      data: { user },
    });
  }

  async freezeAccount(req: Request, res: Response) {
    await userService.freezeMyAccount(req.user!.id);
    clearAuthCookies(res);

    return sendSuccess(res, {
      message: 'Your account has been frozen and signed out.',
      data: null,
    });
  }

  async getPublicProfile(req: Request, res: Response) {
    const { username, page, limit } = req.validatedData as {
      username: string;
      page?: number;
      limit?: number;
    };

    const { profile, publicReplies, meta } = await userService.getPublicProfile(username, { page, limit });
    return sendSuccess(res, {
      message: 'Public profile retrieved successfully',
      data: { profile, publicReplies },
      meta,
    });
  }
}

export const userController = new UserController();
