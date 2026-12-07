/**
 * Public health-check endpoint verifying API availability and PostgreSQL connectivity.
 */
import { Router } from 'express';
import { prisma } from '../../config/prisma';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let databaseStatus: 'connected' | 'unreachable' = 'connected';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    databaseStatus = 'unreachable';
  }

  const statusCode = databaseStatus === 'connected' ? 200 : 503;

  res.status(statusCode).json({
    success: databaseStatus === 'connected',
    status: databaseStatus === 'connected' ? 'ok' : 'degraded',
    service: 'hotel-pms-backend',
    database: databaseStatus,
    timestamp: new Date().toISOString(),
  });
});
