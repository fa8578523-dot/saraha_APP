import { config } from '../config/index.js';
import type { OtpCode, OtpType } from '../generated/prisma/client.js';

const prisma = config.db.client;

export class OtpRepository {
  async findLatestActive(userId: string, type: OtpType): Promise<OtpCode | null> {
    return prisma.otpCode.findFirst({
      where: {
        userId,
        type,
        usedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async createOtp(data: {
    userId: string;
    codeHash: string;
    type: OtpType;
    expiresAt: Date;
  }): Promise<OtpCode> {
    const [, created] = await prisma.$transaction([
      prisma.otpCode.updateMany({
        where: {
          userId: data.userId,
          type: data.type,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      }),
      prisma.otpCode.create({
        data: {
          userId: data.userId,
          codeHash: data.codeHash,
          type: data.type,
          expiresAt: data.expiresAt,
        },
      }),
    ]);

    return created;
  }

  async incrementAttempts(otpId: string): Promise<OtpCode> {
    return prisma.otpCode.update({
      where: { id: otpId },
      data: {
        attempts: { increment: 1 },
      },
    });
  }

  async markUsed(otpId: string): Promise<OtpCode> {
    return prisma.otpCode.update({
      where: { id: otpId },
      data: {
        usedAt: new Date(),
      },
    });
  }
}

export const otpRepository = new OtpRepository();
