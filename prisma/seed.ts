import crypto from 'node:crypto';
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) {
  throw new Error('DATABASE_URL is required to run prisma/seed.ts');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash('Saraha@1234', 12);
  const sampleSenderHash = crypto.createHmac('sha256', 'seed-secret').update('198.51.100.42').digest('hex');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@saraha.local' },
    update: {},
    create: {
      username: 'saraha_admin',
      email: 'admin@saraha.local',
      passwordHash,
      fullName: 'Saraha Admin',
      bio: 'Platform moderator',
      role: 'ADMIN',
      isEmailVerified: true,
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'sara@saraha.local' },
    update: {},
    create: {
      username: 'sara',
      email: 'sara@saraha.local',
      passwordHash,
      fullName: 'Sara Hassan',
      bio: 'Send me honest anonymous feedback or ask me anything!',
      role: 'USER',
      isEmailVerified: true,
      allowMessages: true,
    },
  });

  const existingCount = await prisma.message.count({
    where: { recipientId: demoUser.id },
  });

  if (existingCount === 0) {
    await prisma.message.createMany({
      data: [
        {
          recipientId: demoUser.id,
          content: 'Your TypeScript architecture notes helped our whole team!',
          senderHash: sampleSenderHash,
          isRead: true,
          isFavorite: true,
          replyContent: 'Thank you so much! Really glad they were helpful.',
          repliedAt: new Date(),
          isPublic: true,
        },
        {
          recipientId: demoUser.id,
          content: 'What resources do you recommend for mastering PostgreSQL indexing?',
          senderHash: sampleSenderHash,
          isRead: false,
          isFavorite: false,
          isPublic: false,
        },
      ],
    });
  }

  console.info('[Seed] Completed successfully:', {
    admin: admin.username,
    demoUser: demoUser.username,
  });
}

main()
  .catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
