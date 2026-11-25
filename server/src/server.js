import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import env from './config/env.js';
import { logger } from './config/logger.js';
import { startReminderJob, stopReminderJob } from './jobs/reminder.job.js';
import { initSocketServer } from './sockets/index.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);
  startReminderJob();

  await new Promise((resolve) => {
    httpServer.listen(env.PORT, resolve);
  });

  logger.info(
    { port: env.PORT, env: env.NODE_ENV, clientUrl: env.CLIENT_URL },
    'TaskFlow backend server listening'
  );

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down TaskFlow server...');
    stopReminderJob();
    httpServer.close(async () => {
      await disconnectDatabase();
      logger.info('Shutdown complete');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Fatal error during TaskFlow server startup');
  process.exit(1);
});
