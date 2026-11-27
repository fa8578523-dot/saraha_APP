import { Router } from 'express';
import { messageController } from '../controllers/message.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { sendMessageLimiter } from '../middlewares/rate-limit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  blockSenderValidator,
  listBlockedSendersValidator,
  listInboxValidator,
  messageIdParamValidator,
  replyMessageValidator,
  sendMessageValidator,
  unblockSenderValidator,
  updateFavoriteStatusValidator,
  updateReadStatusValidator,
} from '../validators/message.validator.js';

export const messageRouter = Router();

messageRouter.post(
  '/send/:username',
  sendMessageLimiter,
  sendMessageValidator,
  validate,
  messageController.sendAnonymous.bind(messageController),
);

messageRouter.use(authenticate);

messageRouter.get(
  '/',
  listInboxValidator,
  validate,
  messageController.listInbox.bind(messageController),
);

messageRouter.get('/stats', messageController.getStats.bind(messageController));

messageRouter.get(
  '/blocked-senders',
  listBlockedSendersValidator,
  validate,
  messageController.listBlockedSenders.bind(messageController),
);

messageRouter.delete(
  '/blocked-senders/:blockId',
  unblockSenderValidator,
  validate,
  messageController.unblockSender.bind(messageController),
);

messageRouter.get(
  '/:id',
  messageIdParamValidator,
  validate,
  messageController.getById.bind(messageController),
);

messageRouter.patch(
  '/:id/read',
  updateReadStatusValidator,
  validate,
  messageController.updateReadStatus.bind(messageController),
);

messageRouter.patch(
  '/:id/favorite',
  updateFavoriteStatusValidator,
  validate,
  messageController.updateFavoriteStatus.bind(messageController),
);

messageRouter.put(
  '/:id/reply',
  replyMessageValidator,
  validate,
  messageController.replyToMessage.bind(messageController),
);

messageRouter.delete(
  '/:id/reply',
  messageIdParamValidator,
  validate,
  messageController.clearReply.bind(messageController),
);

messageRouter.delete(
  '/:id',
  messageIdParamValidator,
  validate,
  messageController.deleteMessage.bind(messageController),
);

messageRouter.post(
  '/:id/block-sender',
  blockSenderValidator,
  validate,
  messageController.blockSender.bind(messageController),
);
