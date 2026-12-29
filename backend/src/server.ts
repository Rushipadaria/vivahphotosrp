import { app } from './app';
import { env } from './config/environment';
import { connectDatabase, disconnectDatabase } from './config/database';
import { logger } from './utils/logger';

async function start() {
  try {
    await connectDatabase();
  } catch (err) {
    logger.warn(
      { err },
      'MongoDB not reachable at startup (server will still bind and report degraded on /health)'
    );
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, storage: env.STORAGE_BACKEND },
      'Vivah Photos Bharuch API server running (MongoDB)'
    );
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully...');
    server.close(async () => {
      await disconnectDatabase();
      logger.info('HTTP server and MongoDB connection closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
