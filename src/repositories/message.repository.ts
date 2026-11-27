import { config } from '../config/index.js';
import type { Prisma } from '../generated/prisma/client.js';

const prisma = config.db.client;

export const PRIVATE_MESSAGE_SELECT = {
  id: true,
  recipientId: true,
  content: true,
  isRead: true,
  isFavorite: true,
  replyContent: true,
  repliedAt: true,
  isPublic: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const PUBLIC_QA_SELECT = {
  id: true,
  content: true,
  replyContent: true,
  repliedAt: true,
  createdAt: true,
} as const;

export interface InboxFilterOptions {
  recipientId: string;
  isRead?: boolean;
  isFavorite?: boolean;
  replied?: boolean;
  search?: string;
  skip: number;
  take: number;
}

export class MessageRepository {
  async create(data: { recipientId: string; content: string; senderHash: string }) {
    return prisma.message.create({
      data: {
        recipientId: data.recipientId,
        content: data.content,
        senderHash: data.senderHash,
      },
      select: {
        id: true,
        createdAt: true,
      },
    });
  }

  async findOwnedById(messageId: string, recipientId: string) {
    return prisma.message.findFirst({
      where: {
        id: messageId,
        recipientId,
        deletedAt: null,
      },
      select: PRIVATE_MESSAGE_SELECT,
    });
  }

  async findOwnedWithSenderHash(messageId: string, recipientId: string) {
    return prisma.message.findFirst({
      where: {
        id: messageId,
        recipientId,
        deletedAt: null,
      },
      select: {
        id: true,
        recipientId: true,
        senderHash: true,
      },
    });
  }

  async listInbox(options: InboxFilterOptions) {
    const where: Prisma.MessageWhereInput = {
      recipientId: options.recipientId,
      deletedAt: null,
      ...(options.isRead !== undefined ? { isRead: options.isRead } : {}),
      ...(options.isFavorite !== undefined ? { isFavorite: options.isFavorite } : {}),
      ...(options.replied !== undefined
        ? { replyContent: options.replied ? { not: null } : null }
        : {}),
      ...(options.search
        ? {
            content: {
              contains: options.search,
              mode: 'insensitive',
            },
          }
        : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: options.skip,
        take: options.take,
        select: PRIVATE_MESSAGE_SELECT,
      }),
      prisma.message.count({ where }),
    ]);

    return { items, total };
  }

  async listPublicReplies(recipientId: string, skip: number, take: number) {
    const where: Prisma.MessageWhereInput = {
      recipientId,
      isPublic: true,
      replyContent: { not: null },
      deletedAt: null,
    };

    const [items, total] = await prisma.$transaction([
      prisma.message.findMany({
        where,
        orderBy: { repliedAt: 'desc' },
        skip,
        take,
        select: PUBLIC_QA_SELECT,
      }),
      prisma.message.count({ where }),
    ]);

    return { items, total };
  }

  async getStats(recipientId: string) {
    const baseWhere = { recipientId, deletedAt: null };
    const [total, unread, favorites, publicReplies] = await prisma.$transaction([
      prisma.message.count({ where: baseWhere }),
      prisma.message.count({ where: { ...baseWhere, isRead: false } }),
      prisma.message.count({ where: { ...baseWhere, isFavorite: true } }),
      prisma.message.count({
        where: { ...baseWhere, isPublic: true, replyContent: { not: null } },
      }),
    ]);

    return { total, unread, favorites, publicReplies };
  }

  async updateReadStatus(messageId: string, isRead: boolean) {
    return prisma.message.update({
      where: { id: messageId },
      data: { isRead },
      select: PRIVATE_MESSAGE_SELECT,
    });
  }

  async updateFavoriteStatus(messageId: string, isFavorite: boolean) {
    return prisma.message.update({
      where: { id: messageId },
      data: { isFavorite },
      select: PRIVATE_MESSAGE_SELECT,
    });
  }

  async saveReply(messageId: string, replyContent: string, isPublic: boolean) {
    return prisma.message.update({
      where: { id: messageId },
      data: {
        replyContent,
        repliedAt: new Date(),
        isPublic,
        isRead: true,
      },
      select: PRIVATE_MESSAGE_SELECT,
    });
  }

  async clearReply(messageId: string) {
    return prisma.message.update({
      where: { id: messageId },
      data: {
        replyContent: null,
        repliedAt: null,
        isPublic: false,
      },
      select: PRIVATE_MESSAGE_SELECT,
    });
  }

  async softDelete(messageId: string): Promise<void> {
    await prisma.message.update({
      where: { id: messageId },
      data: {
        deletedAt: new Date(),
        isPublic: false,
      },
    });
  }
}

export const messageRepository = new MessageRepository();
