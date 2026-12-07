/**
 * Protected staff user management routes (restricted to SUPER_ADMIN and MANAGER).
 */
import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import {
  listUsersHandler,
  updateUserRoleHandler,
  updateUserStatusHandler,
} from './users.controller';
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from './users.schema';

export const usersRouter = Router();

usersRouter.use(authenticate, requireRole(Role.SUPER_ADMIN, Role.MANAGER));

usersRouter.get('/', listUsersHandler);

usersRouter.patch(
  '/:id/role',
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(updateUserRoleSchema, 'body'),
  updateUserRoleHandler
);

usersRouter.patch(
  '/:id/status',
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(updateUserStatusSchema, 'body'),
  updateUserStatusHandler
);
