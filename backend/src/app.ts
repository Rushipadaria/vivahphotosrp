import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { corsMiddleware } from './config/cors';
import { env } from './config/environment';
import { checkDatabaseHealth } from './config/database';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';
import { ensureUploadDirs } from './services/storageService';

import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import clientRoutes from './routes/client.routes';
import bookingRoutes from './routes/booking.routes';
import calendarRoutes from './routes/calendar.routes';
import paymentRoutes from './routes/payment.routes';
import teamRoutes from './routes/team.routes';
import serviceRoutes from './routes/service.routes';
import portfolioRoutes from './routes/portfolio.routes';
import albumRoutes from './routes/album.routes';
import mediaRoutes from './routes/media.routes';
import youtubeRoutes from './routes/youtube.routes';
import cmsRoutes from './routes/cms.routes';
import contactRoutes from './routes/contact.routes';
import exportRoutes from './routes/export.routes';
import notificationRoutes from './routes/notification.routes';

ensureUploadDirs();

export const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(corsMiddleware);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(pinoHttp({ logger }));

// Health check endpoint (verifies real PostgreSQL connectivity)
app.get('/health', async (_req, res) => {
  const db = await checkDatabaseHealth();
  const statusCode = db.ok ? 200 : 503;
  res.status(statusCode).json({
    status: db.ok ? 'ok' : 'degraded',
    service: 'vivah-photos-bharuch-api',
    environment: env.NODE_ENV,
    database: db.ok
      ? { status: 'connected', latencyMs: db.latencyMs }
      : { status: 'disconnected', error: db.error },
    timestamp: new Date().toISOString(),
  });
});

// Rate limit all API routes
app.use('/api', apiLimiter);

// REST API modules
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/cms', cmsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
