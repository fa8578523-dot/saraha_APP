import { Router } from 'express';
import { reportController } from '../controllers/report.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createReportValidator,
  listReportsValidator,
  reviewReportValidator,
} from '../validators/report.validator.js';

export const reportRouter = Router();

reportRouter.use(authenticate);

reportRouter.post(
  '/messages/:messageId',
  createReportValidator,
  validate,
  reportController.createReport.bind(reportController),
);

reportRouter.get(
  '/',
  authorize('ADMIN'),
  listReportsValidator,
  validate,
  reportController.listReports.bind(reportController),
);

reportRouter.patch(
  '/:id',
  authorize('ADMIN'),
  reviewReportValidator,
  validate,
  reportController.reviewReport.bind(reportController),
);
