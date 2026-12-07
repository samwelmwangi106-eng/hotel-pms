/**
 * Authentication routers separated into public and protected endpoints.
 * Public: /login, /refresh, /logout. Protected: /register (SUPER_ADMIN/MANAGER), /me.
 */
import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimit.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
} from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';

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
