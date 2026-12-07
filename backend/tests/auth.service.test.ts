/**
 * Unit tests for authentication service logic (registration RBAC, login, refresh rotation, logout).
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  refreshToken: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  $transaction: vi.fn(),
};

vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

let authService: typeof import('../src/modules/auth/auth.service');
let passwordUtils: typeof import('../src/utils/password');
let jwtUtils: typeof import('../src/utils/jwt');
let AppError: typeof import('../src/errors/AppError').AppError;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/test_db';
  process.env.DIRECT_DATABASE_URL = 'postgresql://user:pass@localhost:5432/test_db';
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-minimum-32-characters-long';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-32-characters-long';

  authService = await import('../src/modules/auth/auth.service');
  passwordUtils = await import('../src/utils/password');
  jwtUtils = await import('../src/utils/jwt');
  ({ AppError } = await import('../src/errors/AppError'));
});

beforeEach(() => {
  vi.clearAllMocks();
  mockPrisma.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (tx: typeof mockPrisma) => Promise<unknown>)(mockPrisma);
    }
    return Promise.all(arg as Promise<unknown>[]);
  });
});

describe('auth.service', () => {
  it('blocks non-admin/non-manager roles from registering staff accounts', async () => {
    await expect(
      authService.registerStaffUser(
        {
          id: 'rec-1',
          email: 'rec@hotelpms.local',
          fullName: 'Receptionist',
          role: 'RECEPTIONIST',
        },
        {
          fullName: 'New Staff',
          email: 'new@hotelpms.local',
          password: 'StrongPassword123!',
          role: 'HOUSEKEEPER',
        }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('prevents managers from creating SUPER_ADMIN accounts', async () => {
    await expect(
      authService.registerStaffUser(
        {
          id: 'mgr-1',
          email: 'mgr@hotelpms.local',
          fullName: 'Manager',
          role: 'MANAGER',
        },
        {
          fullName: 'Another Admin',
          email: 'admin2@hotelpms.local',
          password: 'StrongPassword123!',
          role: 'SUPER_ADMIN',
        }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('creates a new staff user and writes an audit log when authorized', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const createdUser = {
      id: 'user-new-1',
      fullName: 'New Receptionist',
      email: 'newrec@hotelpms.local',
      phone: '+1-555-0199',
      role: 'RECEPTIONIST',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockPrisma.user.create.mockResolvedValue(createdUser);
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });

    const result = await authService.registerStaffUser(
      {
        id: 'admin-1',
        email: 'admin@hotelpms.local',
        fullName: 'Super Admin',
        role: 'SUPER_ADMIN',
      },
      {
        fullName: 'New Receptionist',
        email: 'newrec@hotelpms.local',
        password: 'StrongPassword123!',
        phone: '+1-555-0199',
        role: 'RECEPTIONIST',
      },
      '127.0.0.1'
    );

    expect(result.email).toBe('newrec@hotelpms.local');
    expect(mockPrisma.user.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'USER_CREATED',
          entity: 'User',
          entityId: 'user-new-1',
        }),
      })
    );
  });

  it('authenticates an active user, issues JWT + refresh token, and logs LOGIN_SUCCESS', async () => {
    const passwordHash = await passwordUtils.hashPassword('ValidPass123!');
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      fullName: 'Operations Manager',
      email: 'manager@hotelpms.local',
      passwordHash,
      phone: null,
      role: 'MANAGER',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-2' });

    const session = await authService.loginStaff(
      { email: 'manager@hotelpms.local', password: 'ValidPass123!' },
      '127.0.0.1'
    );

    expect(session.user.email).toBe('manager@hotelpms.local');
    expect(session.accessToken).toBeTruthy();
    expect(session.rawRefreshToken).toBeTruthy();
    const verified = jwtUtils.verifyAccessToken(session.accessToken);
    expect(verified.sub).toBe('user-1');
    expect(mockPrisma.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'LOGIN_SUCCESS' }),
      })
    );
  });

  it('rejects login for deactivated accounts and logs LOGIN_BLOCKED_INACTIVE', async () => {
    const passwordHash = await passwordUtils.hashPassword('ValidPass123!');
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-inactive',
      fullName: 'Inactive Staff',
      email: 'inactive@hotelpms.local',
      passwordHash,
      phone: null,
      role: 'HOUSEKEEPER',
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-3' });

    await expect(
      authService.loginStaff({
        email: 'inactive@hotelpms.local',
        password: 'ValidPass123!',
      })
    ).rejects.toBeInstanceOf(AppError);

    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'LOGIN_BLOCKED_INACTIVE' }),
      })
    );
  });

  it('rotates refresh tokens on valid refresh and revokes the previous token', async () => {
    const rawToken = 'valid-opaque-refresh-token-value';
    const tokenHash = jwtUtils.hashRefreshToken(rawToken);

    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-old',
      userId: 'user-1',
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      createdAt: new Date(),
      user: {
        id: 'user-1',
        fullName: 'Operations Manager',
        email: 'manager@hotelpms.local',
        phone: null,
        role: 'MANAGER',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    mockPrisma.refreshToken.update.mockResolvedValue({ id: 'rt-old' });
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-new' });

    const refreshed = await authService.refreshStaffSession(rawToken, '127.0.0.1');

    expect(refreshed.rawRefreshToken).not.toBe(rawToken);
    expect(refreshed.accessToken).toBeTruthy();
    expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'rt-old' },
      })
    );
    expect(mockPrisma.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('revokes all user refresh tokens if a revoked refresh token is reused', async () => {
    const rawToken = 'reused-refresh-token';
    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-revoked',
      userId: 'user-1',
      tokenHash: jwtUtils.hashRefreshToken(rawToken),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(Date.now() - 5_000),
      createdAt: new Date(),
      user: {
        id: 'user-1',
        fullName: 'Operations Manager',
        email: 'manager@hotelpms.local',
        phone: null,
        role: 'MANAGER',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    await expect(
      authService.refreshStaffSession(rawToken, '127.0.0.1')
    ).rejects.toMatchObject({ statusCode: 401, code: 'REVOKED_REFRESH_TOKEN' });

    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1', revokedAt: null },
      })
    );
  });
});
