/**
 * Express route handlers for staff user administration.
 */
import { AppError } from '../../errors/AppError.js';
import {
  listStaffUsers,
  updateStaffUserRole,
  updateStaffUserStatus,
} from './users.service.js';

export async function listUsersHandler(_req, res) {
  const users = await listStaffUsers();
  res.status(200).json({
    success: true,
    data: { users },
  });
}

export async function updateUserRoleHandler(req, res) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const { id } = req.params;
  const { role } = req.body;
  const user = await updateStaffUserRole(req.user, id, role, req.ip);

  res.status(200).json({
    success: true,
    data: { user },
  });
}

export async function updateUserStatusHandler(req, res) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const { id } = req.params;
  const { isActive } = req.body;
  const user = await updateStaffUserStatus(req.user, id, isActive, req.ip);

  res.status(200).json({
    success: true,
    data: { user },
  });
}
