/**
 * Staff user administration service covering listing, role updates,
 * account activation/deactivation, token revocation, and AuditLog entries.
 */
import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../errors/AppError';
import type { AuthenticatedUser } from '../../types/express';
import type { SafeUser } from '../auth/auth.service';

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function listStaffUsers(): Promise<SafeUser[]> {
  return prisma.user.findMany({
    select: SAFE_USER_SELECT,
    orderBy: [{ createdAt: 'desc' }],
  });
}

export async function updateStaffUserRole(
  actor: AuthenticatedUser,
  targetUserId: string,
  newRole: Role,
  ipAddress?: string | null
): Promise<SafeUser> {
  if (actor.id === targetUserId) {
    throw new AppError(
      'You cannot change your own role.',
      400,
      'SELF_ROLE_CHANGE_FORBIDDEN'
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: SAFE_USER_SELECT,
  });

  if (!targetUser) {
    throw new AppError('Staff user not found.', 404, 'USER_NOT_FOUND');
  }

  if (
    actor.role === Role.MANAGER &&
    (targetUser.role === Role.SUPER_ADMIN || newRole === Role.SUPER_ADMIN)
  ) {
    throw new AppError(
      'Managers cannot modify or assign the Super Admin role.',
      403,
      'FORBIDDEN'
    );
  }

  if (targetUser.role === newRole) {
    return targetUser;
  }

  return prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
      select: SAFE_USER_SELECT,
    });

    await tx.auditLog.create({
      data: {
        userId: actor.id,
        action: 'USER_ROLE_CHANGED',
        entity: 'User',
        entityId: targetUserId,
        metadata: {
          previousRole: targetUser.role,
          newRole,
        },
        ipAddress: ipAddress ?? null,
      },
    });

    return updatedUser;
  });
}

export async function updateStaffUserStatus(
  actor: AuthenticatedUser,
  targetUserId: string,
  isActive: boolean,
  ipAddress?: string | null
): Promise<SafeUser> {
  if (actor.id === targetUserId && !isActive) {
    throw new AppError(
      'You cannot deactivate your own account.',
      400,
      'SELF_DEACTIVATION_FORBIDDEN'
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: SAFE_USER_SELECT,
  });

  if (!targetUser) {
    throw new AppError('Staff user not found.', 404, 'USER_NOT_FOUND');
  }

  if (actor.role === Role.MANAGER && targetUser.role === Role.SUPER_ADMIN) {
    throw new AppError(
      'Managers cannot change the status of a Super Admin.',
      403,
      'FORBIDDEN'
    );
  }

  if (targetUser.isActive === isActive) {
    return targetUser;
  }

  return prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: targetUserId },
      data: { isActive },
      select: SAFE_USER_SELECT,
    });

    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: actor.id,
        action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        entity: 'User',
        entityId: targetUserId,
        metadata: {
          targetEmail: targetUser.email,
          isActive,
        },
        ipAddress: ipAddress ?? null,
      },
    });

    return updatedUser;
  });
}
