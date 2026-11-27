import { Router } from 'express';
import { config } from '../config/index.js';
import { sendSuccess } from '../utils/api-response.util.js';
import { authRouter } from './auth.routes.js';
import { messageRouter } from './message.routes.js';
import { reportRouter } from './report.routes.js';
import { userRouter } from './user.routes.js';

export const apiV1Router = Router();

apiV1Router.get('/health', async (_req, res) => {
  await config.db.ping();
  return sendSuccess(res, {
    message: 'Saraha API is healthy',
    data: {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

apiV1Router.use('/auth', authRouter);
apiV1Router.use('/users', userRouter);
apiV1Router.use('/messages', messageRouter);
apiV1Router.use('/reports', reportRouter);
