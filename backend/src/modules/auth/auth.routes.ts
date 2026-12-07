/**
 * Authentication routers separated into public and protected endpoints.
 * Public: /login, /refresh, /logout. Protected: /register (SUPER_ADMIN/MANAGER), /me.
 */
import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { authRateLimiter } from '../../middleware/rateLimit.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
} from './auth.controller';
import { loginSchema, registerSchema } from './auth.schema';

export const publicAuthRouter = Router();
publicAuthRouter.use(authRateLimiter);
publicAuthRouter.post('/login', validateRequest(loginSchema), loginHandler);
publicAuthRouter.post('/refresh', refreshHandler);
publicAuthRouter.post('/logout', logoutHandler);

export const protectedAuthRouter = Router();
protectedAuthRouter.use(authRateLimiter);
protectedAuthRouter.get('/me', authenticate, meHandler);
protectedAuthRouter.post(
  '/register',
  authenticate,
  requireRole(Role.SUPER_ADMIN, Role.MANAGER),
  validateRequest(registerSchema),
  registerHandler
);
