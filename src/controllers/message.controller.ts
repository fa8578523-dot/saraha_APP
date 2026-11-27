import type { Request, Response } from 'express';
import { messageService } from '../services/message.service.js';
import { sendCreated, sendSuccess } from '../utils/api-response.util.js';
import { computeSenderHash } from '../utils/fingerprint.util.js';

export class MessageController {
  async sendAnonymous(req: Request, res: Response) {
    const { username, content } = req.validatedData as {
      username: string;
      content: string;
    };

    const senderHash = computeSenderHash(req);
    const result = await messageService.sendAnonymousMessage({
      username,
      content,
      senderHash,
    });

    return sendCreated(res, 'Anonymous message sent successfully', { message: result });
  }

  async listInbox(req: Request, res: Response) {
    const query = req.validatedData as {
      page?: number;
      limit?: number;
      isRead?: boolean;
      isFavorite?: boolean;
      replied?: boolean;
      search?: string;
    };

    const { messages, meta } = await messageService.listInbox(req.user!.id, query);
    return sendSuccess(res, {
      message: 'Inbox messages retrieved successfully',
      data: { messages },
      meta,
    });
  }

  async getStats(req: Request, res: Response) {
    const stats = await messageService.getStats(req.user!.id);
    return sendSuccess(res, {
      message: 'Message statistics retrieved successfully',
      data: { stats },
    });
  }

  async getById(req: Request, res: Response) {
    const { id } = req.validatedData as { id: string };
    const message = await messageService.getMessageById(req.user!.id, id);

    return sendSuccess(res, {
      message: 'Message retrieved successfully',
      data: { message },
    });
  }

  async updateReadStatus(req: Request, res: Response) {
    const { id, isRead } = req.validatedData as { id: string; isRead: boolean };
    const message = await messageService.setReadStatus(req.user!.id, id, isRead);

    return sendSuccess(res, {
      message: 'Message read status updated',
      data: { message },
    });
  }

  async updateFavoriteStatus(req: Request, res: Response) {
    const { id, isFavorite } = req.validatedData as { id: string; isFavorite?: boolean };
    const message = await messageService.toggleOrSetFavorite(req.user!.id, id, isFavorite);

    return sendSuccess(res, {
      message: 'Message favorite status updated',
      data: { message },
    });
  }

  async replyToMessage(req: Request, res: Response) {
    const { id, replyContent, isPublic } = req.validatedData as {
      id: string;
      replyContent: string;
      isPublic?: boolean;
    };

    const message = await messageService.replyToMessage(req.user!.id, id, { replyContent, isPublic });
    return sendSuccess(res, {
      message: 'Reply saved successfully',
      data: { message },
    });
  }

  async clearReply(req: Request, res: Response) {
    const { id } = req.validatedData as { id: string };
    const message = await messageService.clearReply(req.user!.id, id);

    return sendSuccess(res, {
      message: 'Reply removed successfully',
      data: { message },
    });
  }

  async deleteMessage(req: Request, res: Response) {
    const { id } = req.validatedData as { id: string };
    await messageService.deleteMessage(req.user!.id, id);

    return sendSuccess(res, {
      message: 'Message deleted successfully',
      data: null,
    });
  }

  async blockSender(req: Request, res: Response) {
    const { id, reason } = req.validatedData as { id: string; reason?: string };
    const blockRecord = await messageService.blockSenderFromMessage(req.user!.id, id, reason);

    return sendCreated(res, 'Anonymous sender has been blocked', { block: blockRecord });
  }

  async listBlockedSenders(req: Request, res: Response) {
    const query = req.validatedData as { page?: number; limit?: number };
    const { blockedSenders, meta } = await messageService.listBlockedSenders(req.user!.id, query);

    return sendSuccess(res, {
      message: 'Blocked senders retrieved successfully',
      data: { blockedSenders },
      meta,
    });
  }

  async unblockSender(req: Request, res: Response) {
    const { blockId } = req.validatedData as { blockId: string };
    await messageService.unblockSender(req.user!.id, blockId);

    return sendSuccess(res, {
      message: 'Anonymous sender has been unblocked',
      data: null,
    });
  }
}

export const messageController = new MessageController();
