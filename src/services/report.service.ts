import type { ReportReason, ReportStatus } from '../generated/prisma/client.js';
import { messageRepository } from '../repositories/message.repository.js';
import { reportRepository } from '../repositories/report.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/app-error.util.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.util.js';

export class ReportService {
  async reportMessage(
    reporterId: string,
    input: {
      messageId: string;
      reason: ReportReason;
      details?: string;
      blockSender?: boolean;
    },
  ) {
    const message = await messageRepository.findOwnedWithSenderHash(input.messageId, reporterId);
    if (!message) {
      throw AppError.notFound('Message not found', 'MESSAGE_NOT_FOUND');
    }

    const existingReport = await reportRepository.findByMessageAndReporter(input.messageId, reporterId);
    if (existingReport) {
      throw AppError.conflict('You have already reported this message', 'ALREADY_REPORTED');
    }

    const report = await reportRepository.create({
      messageId: input.messageId,
      reporterId,
      reason: input.reason,
      details: input.details ?? null,
    });

    if (input.blockSender) {
      await userRepository.blockSender({
        userId: reporterId,
        senderHash: message.senderHash,
        sourceMessageId: message.id,
        reason: `Reported for ${input.reason}`,
      });
    }

    return report;
  }

  async listReports(query: { status?: ReportStatus; page?: number; limit?: number }) {
    const { page, limit, skip } = parsePagination(query, 50);
    const { items, total } = await reportRepository.listAll({
      status: query.status,
      skip,
      take: limit,
    });

    return {
      reports: items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async reviewReport(adminId: string, reportId: string, status: ReportStatus) {
    const existing = await reportRepository.findById(reportId);
    if (!existing) {
      throw AppError.notFound('Abuse report not found', 'REPORT_NOT_FOUND');
    }

    return reportRepository.review(reportId, {
      status,
      reviewedById: adminId,
    });
  }
}

export const reportService = new ReportService();
