import type { Request, Response } from 'express';
import type { ReportReason, ReportStatus } from '../generated/prisma/client.js';
import { reportService } from '../services/report.service.js';
import { sendCreated, sendSuccess } from '../utils/api-response.util.js';

export class ReportController {
  async createReport(req: Request, res: Response) {
    const data = req.validatedData as {
      messageId: string;
      reason: ReportReason;
      details?: string;
      blockSender?: boolean;
    };

    const report = await reportService.reportMessage(req.user!.id, data);
    return sendCreated(res, 'Message report submitted successfully', { report });
  }

  async listReports(req: Request, res: Response) {
    const query = req.validatedData as {
      status?: ReportStatus;
      page?: number;
      limit?: number;
    };

    const { reports, meta } = await reportService.listReports(query);
    return sendSuccess(res, {
      message: 'Abuse reports retrieved successfully',
      data: { reports },
      meta,
    });
  }

  async reviewReport(req: Request, res: Response) {
    const { id, status } = req.validatedData as {
      id: string;
      status: ReportStatus;
    };

    const report = await reportService.reviewReport(req.user!.id, id, status);
    return sendSuccess(res, {
      message: 'Abuse report status updated',
      data: { report },
    });
  }
}

export const reportController = new ReportController();
