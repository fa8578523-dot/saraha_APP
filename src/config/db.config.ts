import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { EnvConfig } from './env.config.js';

export class DatabaseConfig {
  private static instance: DatabaseConfig | undefined;

  public readonly client: PrismaClient;

  private constructor(env: EnvConfig) {
    const adapter = new PrismaPg({
      connectionString: env.DATABASE_URL,
    });

    this.client = new PrismaClient({
      adapter,
      log: env.isDevelopment ? ['warn', 'error'] : ['error'],
    });
  }

  public static getInstance(): DatabaseConfig {
    if (!DatabaseConfig.instance) {
      DatabaseConfig.instance = new DatabaseConfig(EnvConfig.getInstance());
    }
    return DatabaseConfig.instance;
  }

  public async connect(): Promise<void> {
    await this.client.$connect();
    await this.ping();
  }

  public async ping(): Promise<void> {
    await this.client.$queryRaw`SELECT 1`;
  }

  public async disconnect(): Promise<void> {
    await this.client.$disconnect();
  }
}
