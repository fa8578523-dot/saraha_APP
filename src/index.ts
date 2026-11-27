import { app } from './app.js';
import { config } from './config/index.js';

async function bootstrap(): Promise<void> {
  await config.db.connect();
  console.info('[DB] Connected to PostgreSQL successfully');

  const server = app.listen(config.env.PORT, () => {
    console.info(
      `[Server] Saraha API running in ${config.env.NODE_ENV} mode on http://localhost:${config.env.PORT}/api/v1`,
    );
  });

  const shutdown = async (signal: string) => {
    console.info(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await config.db.disconnect();
      console.info('[DB] PostgreSQL connection closed');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    console.error('[UnhandledRejection]', reason);
  });

  process.on('uncaughtException', async (error) => {
    console.error('[UncaughtException]', error);
    await config.db.disconnect();
    process.exit(1);
  });
}

void bootstrap();
