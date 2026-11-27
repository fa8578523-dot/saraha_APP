import { config } from '../config/index.js';
import { messageRepository } from '../repositories/message.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/app-error.util.js';
import type { AuthTokenPair } from '../utils/cookie.util.js';
import { deleteLocalAvatarByUrl, safeDeleteFilePath } from '../utils/file.util.js';
import { hashPassword, verifyPassword } from '../utils/hash.util.js';
import { signTokenPair } from '../utils/jwt.util.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.util.js';

export class UserService {
  async getMyProfile(userId: string) {
    const [user, stats] = await Promise.all([
      userRepository.findSafeById(userId),
      messageRepository.getStats(userId),
    ]);

    if (!user) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    return {
      user: {
        ...user,
        shareUrl: `${config.env.APP_URL}/u/${user.username}`,
      },
      stats,
    };
  }

  async updateProfile(
    userId: string,
    input: {
      fullName?: string;
      username?: string;
      bio?: string | null;
      allowMessages?: boolean;
    },
  ) {
    const hasUpdates =
      input.fullName !== undefined ||
      input.username !== undefined ||
      input.bio !== undefined ||
      input.allowMessages !== undefined;

    if (!hasUpdates) {
      throw AppError.badRequest('Provide at least one profile field to update', undefined, 'EMPTY_UPDATE');
    }

    if (input.username !== undefined) {
      const existing = await userRepository.findByUsername(input.username);
      if (existing && existing.id !== userId) {
        throw AppError.conflict('Username is already taken', 'USERNAME_TAKEN');
      }
    }

    const normalizedBio = typeof input.bio === 'string' ? input.bio.trim() || null : input.bio;
    const updated = await userRepository.updateProfile(userId, {
      ...input,
      ...(normalizedBio !== undefined ? { bio: normalizedBio } : {}),
    });

    return {
      ...updated,
      shareUrl: `${config.env.APP_URL}/u/${updated.username}`,
    };
  }

  async changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string },
  ): Promise<AuthTokenPair> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const isCurrentValid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw AppError.unauthorized('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }

    const newHash = await hashPassword(input.newPassword);
    const updatedUser = await userRepository.updatePasswordAndBumpTokenVersion(userId, newHash);

    return signTokenPair({
      userId: updatedUser.id,
      role: updatedUser.role,
      tokenVersion: updatedUser.tokenVersion,
    });
  }

  async uploadAvatar(userId: string, file: Express.Multer.File | undefined) {
    if (!file) {
      throw AppError.badRequest('Please upload an image file in the "avatar" field', undefined, 'MISSING_AVATAR_FILE');
    }

    const currentUser = await userRepository.findById(userId);
    if (!currentUser) {
      await safeDeleteFilePath(file.path);
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const newAvatarUrl = `/uploads/avatars/${file.filename}`;

    try {
      const updatedUser = await userRepository.updateAvatar(userId, newAvatarUrl);
      if (currentUser.avatarUrl && currentUser.avatarUrl !== newAvatarUrl) {
        await deleteLocalAvatarByUrl(currentUser.avatarUrl);
      }
      return updatedUser;
    } catch (err) {
      await safeDeleteFilePath(file.path);
      throw err;
    }
  }

  async removeAvatar(userId: string) {
    const currentUser = await userRepository.findById(userId);
    if (!currentUser) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const updatedUser = await userRepository.updateAvatar(userId, null);
    if (currentUser.avatarUrl) {
      await deleteLocalAvatarByUrl(currentUser.avatarUrl);
    }

    return updatedUser;
  }

  async freezeMyAccount(userId: string) {
    return userRepository.freezeAccount(userId);
  }

  async getPublicProfile(username: string, query: { page?: number; limit?: number }) {
    const profileRecord = await userRepository.findPublicProfileByUsername(username);
    if (!profileRecord || profileRecord.status !== 'ACTIVE') {
      throw AppError.notFound('Public profile not found', 'PROFILE_NOT_FOUND');
    }

    const { page, limit, skip } = parsePagination(query, 50);
    const { items, total } = await messageRepository.listPublicReplies(profileRecord.id, skip, limit);
    const meta = buildPaginationMeta(page, limit, total);

    const { status: _status, id: _id, ...publicProfile } = profileRecord;

    return {
      profile: publicProfile,
      publicReplies: items,
      meta,
    };
  }
}

export const userService = new UserService();
