import { config } from '../config/index.js';
import type { Prisma, ReportReason, ReportStatus } from '../generated/prisma/client.js';

const prisma = config.db.client;

const REPORT_DETAIL_SELECT = {
  id: true,
  messageId: true,
  reason: true,
  details: true,
  status: true,
  reviewedAt: true,
  createdAt: true,
  message: {
    select: {
      id: true,
      content: true,
      createdAt: true,
      deletedAt: true,
    },
  },
  reporter: {
    select: {
      id: true,
      username: true,
      email: true,
    },
  },
  reviewedBy: {
    select: {
      id: true,
      username: true,
    },
  },
} as const;

export class ReportRepository {
  async findByMessageAndReporter(messageId: string, reporterId: string) {
    return prisma.abuseReport.findUnique({
      where: {
        messageId_reporterId: {
          messageId,
          reporterId,
        },
      },
    });
  }

  async create(data: {
    messageId: string;
    reporterId: string;
    reason: ReportReason;
    details?: string | null;
  }) {
    return prisma.abuseReport.create({
      data: {
        messageId: data.messageId,
        reporterId: data.reporterId,
        reason: data.reason,
        details: data.details ?? null,
      },
      select: {
        id: true,
        messageId: true,
        reason: true,
        details: true,
        status: true,
        createdAt: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.abuseReport.findUnique({
      where: { id },
      select: REPORT_DETAIL_SELECT,
    });
  }

  async listAll(options: { status?: ReportStatus; skip: number; take: number }) {
    const where: Prisma.AbuseReportWhereInput = {
      ...(options.status ? { status: options.status } : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.abuseReport.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: options.skip,
        take: options.take,
        select: REPORT_DETAIL_SELECT,
      }),
      prisma.abuseReport.count({ where }),
    ]);

    return { items, total };
  }

  async review(reportId: string, data: { status: ReportStatus; reviewedById: string }) {
    return prisma.abuseReport.update({
      where: { id: reportId },
      data: {
        status: data.status,
        reviewedById: data.reviewedById,
        reviewedAt: new Date(),
      },
      select: REPORT_DETAIL_SELECT,
    });
  }
}

export const reportRepository = new ReportRepository();
