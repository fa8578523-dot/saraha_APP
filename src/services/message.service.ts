import { messageRepository } from '../repositories/message.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/app-error.util.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.util.js';

export class MessageService {
  async sendAnonymousMessage(input: { username: string; content: string; senderHash: string }) {
    const recipient = await userRepository.findByUsername(input.username);
    if (!recipient || recipient.status !== 'ACTIVE' || !recipient.isEmailVerified) {
      throw AppError.notFound('Recipient profile not found', 'RECIPIENT_NOT_FOUND');
    }

    if (!recipient.allowMessages) {
      throw AppError.forbidden('This user has paused receiving anonymous messages', 'MESSAGES_DISABLED');
    }

    const isBlocked = await userRepository.isSenderBlocked(recipient.id, input.senderHash);
    if (isBlocked) {
      throw AppError.forbidden('You are unable to send messages to this user', 'SENDER_BLOCKED');
    }

    return messageRepository.create({
      recipientId: recipient.id,
      content: input.content,
      senderHash: input.senderHash,
    });
  }

  async listInbox(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      isRead?: boolean;
      isFavorite?: boolean;
      replied?: boolean;
      search?: string;
    },
  ) {
    const { page, limit, skip } = parsePagination(query, 50);
    const { items, total } = await messageRepository.listInbox({
      recipientId: userId,
      isRead: query.isRead,
      isFavorite: query.isFavorite,
      replied: query.replied,
      search: query.search,
      skip,
      take: limit,
    });

    return {
      messages: items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getStats(userId: string) {
    return messageRepository.getStats(userId);
  }

  async getMessageById(userId: string, messageId: string) {
    const message = await messageRepository.findOwnedById(messageId, userId);
    if (!message) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    if (!message.isRead) {
      return messageRepository.updateReadStatus(messageId, true);
    }

    return message;
  }

  async setReadStatus(userId: string, messageId: string, isRead: boolean) {
    const existing = await messageRepository.findOwnedById(messageId, userId);
    if (!existing) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    return messageRepository.updateReadStatus(messageId, isRead);
  }

  async toggleOrSetFavorite(userId: string, messageId: string, isFavorite?: boolean) {
    const existing = await messageRepository.findOwnedById(messageId, userId);
    if (!existing) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    const targetStatus = isFavorite !== undefined ? isFavorite : !existing.isFavorite;
    return messageRepository.updateFavoriteStatus(messageId, targetStatus);
  }

  async replyToMessage(
    userId: string,
    messageId: string,
    input: { replyContent: string; isPublic?: boolean },
  ) {
    const existing = await messageRepository.findOwnedById(messageId, userId);
    if (!existing) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    return messageRepository.saveReply(messageId, input.replyContent, input.isPublic ?? false);
  }

  async clearReply(userId: string, messageId: string) {
    const existing = await messageRepository.findOwnedById(messageId, userId);
    if (!existing) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    return messageRepository.clearReply(messageId);
  }

  async deleteMessage(userId: string, messageId: string): Promise<void> {
    const existing = await messageRepository.findOwnedById(messageId, userId);
    if (!existing) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    await messageRepository.softDelete(messageId);
  }

  async blockSenderFromMessage(userId: string, messageId: string, reason?: string) {
    const message = await messageRepository.findOwnedWithSenderHash(messageId, userId);
    if (!message) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    return userRepository.blockSender({
      userId,
      senderHash: message.senderHash,
      sourceMessageId: message.id,
      reason: reason ?? null,
    });
  }

  async listBlockedSenders(userId: string, query: { page?: number; limit?: number }) {
    const { page, limit, skip } = parsePagination(query, 50);
    const { items, total } = await userRepository.listBlockedSenders(userId, skip, limit);

    return {
      blockedSenders: items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async unblockSender(userId: string, blockId: string): Promise<void> {
    const removed = await userRepository.unblockSender(userId, blockId);
    if (!removed) {
      throw AppError.notFound('Blocked sender entry not found', 'BLOCK_NOT_FOUND');
    }
  }
}

export const messageService = new MessageService();
