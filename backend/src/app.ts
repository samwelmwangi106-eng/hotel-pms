/**
 * Main Express application wiring security headers, CORS, JSON parsing,
 * cookie parsing, request logging, public/protected route separation, and global error handling.
 */
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { authenticate } from './middleware/auth.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { requestLogger } from './middleware/requestLogger.middleware';
import {
  protectedAuthRouter,
  publicAuthRouter,
} from './modules/auth/auth.routes';
import { healthRouter } from './modules/health/health.routes';
import { usersRouter } from './modules/users/users.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestLogger);

  // Public routes: health check, login, refresh, logout
  app.use('/api/health', healthRouter);
  app.use('/api/auth', publicAuthRouter);

  // Enforce JWT authentication on every other /api/* route by default
  app.use('/api', authenticate);
  app.use('/api/auth', protectedAuthRouter);
  app.use('/api/users', usersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
