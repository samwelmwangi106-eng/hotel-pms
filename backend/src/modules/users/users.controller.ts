/**
 * Express route handlers for staff user administration.
 */
import type { Request, Response } from 'express';
import { AppError } from '../../errors/AppError';
import type {
  UpdateUserRoleInput,
  UpdateUserStatusInput,
} from './users.schema';
import {
  listStaffUsers,
  updateStaffUserRole,
  updateStaffUserStatus,
} from './users.service';

export async function listUsersHandler(
  _req: Request,
  res: Response
): Promise<void> {
  const users = await listStaffUsers();
  res.status(200).json({
    success: true,
    data: { users },
  });
}

export async function updateUserRoleHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const { id } = req.params as { id: string };
  const { role } = req.body as UpdateUserRoleInput;
  const user = await updateStaffUserRole(req.user, id, role, req.ip);

  res.status(200).json({
    success: true,
    data: { user },
  });
}

export async function updateUserStatusHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const { id } = req.params as { id: string };
  const { isActive } = req.body as UpdateUserStatusInput;
  const user = await updateStaffUserStatus(req.user, id, isActive, req.ip);

  res.status(200).json({
    success: true,
    data: { user },
  });
}
