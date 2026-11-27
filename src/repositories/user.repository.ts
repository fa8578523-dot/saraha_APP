import { config } from '../config/index.js';
import type { User, UserRole } from '../generated/prisma/client.js';

const prisma = config.db.client;

export const SAFE_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  bio: true,
  avatarUrl: true,
  role: true,
  status: true,
  isEmailVerified: true,
  allowMessages: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const PUBLIC_PROFILE_SELECT = {
  id: true,
  username: true,
  fullName: true,
  bio: true,
  avatarUrl: true,
  allowMessages: true,
  createdAt: true,
} as const;

export class UserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findSafeById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });
  }

  async findPublicProfileByUsername(username: string) {
    return prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: {
        ...PUBLIC_PROFILE_SELECT,
        status: true,
      },
    });
  }

  async findByEmailOrUsername(email: string, username: string) {
    return prisma.user.findFirst({
      where: {
        OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
      },
      select: {
        id: true,
        email: true,
        username: true,
      },
    });
  }

  async create(data: {
    username: string;
    email: string;
    passwordHash: string;
    fullName: string;
    role?: UserRole;
    isEmailVerified?: boolean;
  }) {
    return prisma.user.create({
      data: {
        username: data.username.toLowerCase(),
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        fullName: data.fullName,
        ...(data.role ? { role: data.role } : {}),
        ...(data.isEmailVerified !== undefined ? { isEmailVerified: data.isEmailVerified } : {}),
      },
      select: SAFE_USER_SELECT,
    });
  }

  async markEmailVerified(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { isEmailVerified: true },
      select: SAFE_USER_SELECT,
    });
  }

  async updateProfile(
    userId: string,
    data: {
      fullName?: string;
      username?: string;
      bio?: string | null;
      allowMessages?: boolean;
    },
  ) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.username !== undefined ? { username: data.username.toLowerCase() } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.allowMessages !== undefined ? { allowMessages: data.allowMessages } : {}),
      },
      select: SAFE_USER_SELECT,
    });
  }

  async updateAvatar(userId: string, avatarUrl: string | null) {
    return prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: SAFE_USER_SELECT,
    });
  }

  async updatePasswordAndBumpTokenVersion(userId: string, passwordHash: string): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });
  }

  async incrementTokenVersion(userId: string): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: { increment: 1 },
      },
    });
  }

  async freezeAccount(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        status: 'FROZEN',
        allowMessages: false,
        tokenVersion: { increment: 1 },
      },
      select: SAFE_USER_SELECT,
    });
  }

  async isSenderBlocked(userId: string, senderHash: string): Promise<boolean> {
    const record = await prisma.blockedSender.findUnique({
      where: {
        userId_senderHash: {
          userId,
          senderHash,
        },
      },
      select: { id: true },
    });
    return Boolean(record);
  }

  async blockSender(data: {
    userId: string;
    senderHash: string;
    sourceMessageId?: string;
    reason?: string | null;
  }) {
    return prisma.blockedSender.upsert({
      where: {
        userId_senderHash: {
          userId: data.userId,
          senderHash: data.senderHash,
        },
      },
      update: {
        ...(data.reason !== undefined ? { reason: data.reason } : {}),
        ...(data.sourceMessageId !== undefined ? { sourceMessageId: data.sourceMessageId } : {}),
      },
      create: {
        userId: data.userId,
        senderHash: data.senderHash,
        sourceMessageId: data.sourceMessageId ?? null,
        reason: data.reason ?? null,
      },
      select: {
        id: true,
        sourceMessageId: true,
        reason: true,
        createdAt: true,
      },
    });
  }

  async listBlockedSenders(userId: string, skip: number, take: number) {
    const [items, total] = await prisma.$transaction([
      prisma.blockedSender.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        select: {
          id: true,
          sourceMessageId: true,
          reason: true,
          createdAt: true,
        },
      }),
      prisma.blockedSender.count({ where: { userId } }),
    ]);

    return { items, total };
  }

  async unblockSender(userId: string, blockId: string): Promise<boolean> {
    const result = await prisma.blockedSender.deleteMany({
      where: {
        id: blockId,
        userId,
      },
    });
    return result.count > 0;
  }
}

export const userRepository = new UserRepository();
