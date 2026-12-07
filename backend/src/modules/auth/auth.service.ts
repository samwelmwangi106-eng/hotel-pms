/**
 * Core authentication service handling staff registration, login, refresh rotation,
 * logout revocation, profile lookup, and AuditLog persistence.
 */
import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../errors/AppError';
import type { AuthenticatedUser } from '../../types/express';
import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from '../../utils/jwt';
import { hashPassword, verifyPassword } from '../../utils/password';
import type { LoginInput, RegisterInput } from './auth.schema';

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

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

export interface AuthSessionResult {
  accessToken: string;
  rawRefreshToken: string;
  user: SafeUser;
}

export async function registerStaffUser(
  actor: AuthenticatedUser,
  input: RegisterInput,
  ipAddress?: string | null
): Promise<SafeUser> {
  if (actor.role !== Role.SUPER_ADMIN && actor.role !== Role.MANAGER) {
    throw new AppError(
      'Only Super Admins or Managers can create staff accounts.',
      403,
      'FORBIDDEN'
    );
  }

  if (actor.role === Role.MANAGER && input.role === Role.SUPER_ADMIN) {
    throw new AppError(
      'Managers cannot create Super Admin accounts.',
      403,
      'FORBIDDEN'
    );
  }

  const normalizedEmail = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        fullName: input.fullName,
        email: normalizedEmail,
        passwordHash,
        phone: input.phone ?? null,
        role: input.role,
        isActive: true,
      },
      select: SAFE_USER_SELECT,
    });

    await tx.auditLog.create({
      data: {
        userId: actor.id,
        action: 'USER_CREATED',
        entity: 'User',
        entityId: createdUser.id,
        metadata: {
          createdEmail: createdUser.email,
          assignedRole: createdUser.role,
        },
        ipAddress: ipAddress ?? null,
      },
    });

    return createdUser;
  });
}

export async function loginStaff(
  input: LoginInput,
  ipAddress?: string | null
): Promise<AuthSessionResult> {
  const normalizedEmail = input.email.toLowerCase();
  const userRecord = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!userRecord) {
    await prisma.auditLog.create({
      data: {
        userId: null,
        action: 'LOGIN_FAILED',
        entity: 'User',
        metadata: { email: normalizedEmail, reason: 'USER_NOT_FOUND' },
        ipAddress: ipAddress ?? null,
      },
    });
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await verifyPassword(
    input.password,
    userRecord.passwordHash
  );

  if (!passwordMatches) {
    await prisma.auditLog.create({
      data: {
        userId: userRecord.id,
        action: 'LOGIN_FAILED',
        entity: 'User',
        entityId: userRecord.id,
        metadata: { email: normalizedEmail, reason: 'INVALID_PASSWORD' },
        ipAddress: ipAddress ?? null,
      },
    });
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!userRecord.isActive) {
    await prisma.auditLog.create({
      data: {
        userId: userRecord.id,
        action: 'LOGIN_BLOCKED_INACTIVE',
        entity: 'User',
        entityId: userRecord.id,
        metadata: { email: normalizedEmail },
        ipAddress: ipAddress ?? null,
      },
    });
    throw new AppError(
      'Your account has been deactivated. Contact a manager.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const accessToken = signAccessToken({
    sub: userRecord.id,
    email: userRecord.email,
    fullName: userRecord.fullName,
    role: userRecord.role,
  });

  const { rawToken, tokenHash, expiresAt } = generateRefreshToken();

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.create({
      data: {
        userId: userRecord.id,
        tokenHash,
        expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: userRecord.id,
        action: 'LOGIN_SUCCESS',
        entity: 'User',
        entityId: userRecord.id,
        metadata: { role: userRecord.role },
        ipAddress: ipAddress ?? null,
      },
    });
  });

  const safeUser: SafeUser = {
    id: userRecord.id,
    fullName: userRecord.fullName,
    email: userRecord.email,
    phone: userRecord.phone,
    role: userRecord.role,
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
    updatedAt: userRecord.updatedAt,
  };

  return {
    accessToken,
    rawRefreshToken: rawToken,
    user: safeUser,
  };
}

export async function refreshStaffSession(
  rawRefreshToken: string | undefined,
  ipAddress?: string | null
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is required.', 401, 'MISSING_REFRESH_TOKEN');
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);
  const existingToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: SAFE_USER_SELECT,
      },
    },
  });

  if (!existingToken) {
    throw new AppError('Invalid refresh token.', 401, 'INVALID_REFRESH_TOKEN');
  }

  if (existingToken.revokedAt !== null) {
    // Possible token reuse: revoke all remaining active tokens for this user.
    await prisma.$transaction([
      prisma.refreshToken.updateMany({
        where: { userId: existingToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          userId: existingToken.userId,
          action: 'REFRESH_TOKEN_REUSE_DETECTED',
          entity: 'RefreshToken',
          entityId: existingToken.id,
          ipAddress: ipAddress ?? null,
        },
      }),
    ]);

    throw new AppError(
      'Refresh token has been revoked.',
      401,
      'REVOKED_REFRESH_TOKEN'
    );
  }

  if (existingToken.expiresAt.getTime() <= Date.now()) {
    throw new AppError(
      'Refresh token has expired. Please log in again.',
      401,
      'EXPIRED_REFRESH_TOKEN'
    );
  }

  if (!existingToken.user.isActive) {
    await prisma.refreshToken.update({
      where: { id: existingToken.id },
      data: { revokedAt: new Date() },
    });
    throw new AppError(
      'Your account has been deactivated.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const nextRefresh = generateRefreshToken();
  const accessToken = signAccessToken({
    sub: existingToken.user.id,
    email: existingToken.user.email,
    fullName: existingToken.user.fullName,
    role: existingToken.user.role,
  });

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: existingToken.id },
      data: { revokedAt: new Date() },
    });

    await tx.refreshToken.create({
      data: {
        userId: existingToken.user.id,
        tokenHash: nextRefresh.tokenHash,
        expiresAt: nextRefresh.expiresAt,
      },
    });
  });

  return {
    accessToken,
    rawRefreshToken: nextRefresh.rawToken,
    user: existingToken.user,
  };
}

export async function logoutStaff(
  rawRefreshToken: string | undefined,
  ipAddress?: string | null
): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);
  const existingToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, revokedAt: true },
  });

  if (!existingToken) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    if (existingToken.revokedAt === null) {
      await tx.refreshToken.update({
        where: { id: existingToken.id },
        data: { revokedAt: new Date() },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: existingToken.userId,
        action: 'LOGOUT',
        entity: 'User',
        entityId: existingToken.userId,
        ipAddress: ipAddress ?? null,
      },
    });
  });
}

export async function getCurrentStaffUser(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  if (!user.isActive) {
    throw new AppError('Account is deactivated.', 403, 'ACCOUNT_INACTIVE');
  }

  return user;
}
