/**
 * Unit tests for authentication and role-based authorization middleware.
 */
import type { NextFunction, Request, Response } from 'express';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let authenticate: typeof import('../src/middleware/auth.middleware').authenticate;
let requireRole: typeof import('../src/middleware/auth.middleware').requireRole;
let signAccessToken: typeof import('../src/utils/jwt').signAccessToken;
let AppError: typeof import('../src/errors/AppError').AppError;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/test_db';
  process.env.DIRECT_DATABASE_URL = 'postgresql://user:pass@localhost:5432/test_db';
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-minimum-32-characters-long';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-32-characters-long';

  ({ authenticate, requireRole } = await import('../src/middleware/auth.middleware'));
  ({ signAccessToken } = await import('../src/utils/jwt'));
  ({ AppError } = await import('../src/errors/AppError'));
});

function createMockRequest(headers: Record<string, string> = {}): Request {
  return { headers } as unknown as Request;
}

describe('auth.middleware', () => {
  it('rejects requests without an Authorization Bearer header', () => {
    const req = createMockRequest();
    const res = {} as Response;
    const next = vi.fn<NextFunction>();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0]?.[0] as unknown;
    expect(error).toBeInstanceOf(AppError);
    expect((error as InstanceType<typeof AppError>).statusCode).toBe(401);
  });

  it('rejects requests with an invalid JWT token', () => {
    const req = createMockRequest({ authorization: 'Bearer invalid.jwt.token' });
    const res = {} as Response;
    const next = vi.fn<NextFunction>();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0]?.[0] as unknown;
    expect(error).toBeInstanceOf(AppError);
    expect((error as InstanceType<typeof AppError>).statusCode).toBe(401);
  });

  it('attaches req.user when given a valid JWT access token', () => {
    const token = signAccessToken({
      sub: 'user-123',
      email: 'manager@hotelpms.local',
      fullName: 'Operations Manager',
      role: 'MANAGER',
    });

    const req = createMockRequest({ authorization: `Bearer ${token}` });
    const res = {} as Response;
    const next = vi.fn<NextFunction>();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: 'user-123',
      email: 'manager@hotelpms.local',
      fullName: 'Operations Manager',
      role: 'MANAGER',
    });
  });

  it('forbids access when user role is not in allowedRoles', () => {
    const req = {
      user: {
        id: 'user-234',
        email: 'hk@hotelpms.local',
        fullName: 'Housekeeper',
        role: 'HOUSEKEEPER',
      },
    } as unknown as Request;
    const res = {} as Response;
    const next = vi.fn<NextFunction>();

    requireRole('SUPER_ADMIN', 'MANAGER')(req, res, next);

    const error = next.mock.calls[0]?.[0] as unknown;
    expect(error).toBeInstanceOf(AppError);
    expect((error as InstanceType<typeof AppError>).statusCode).toBe(403);
  });

  it('allows access when user role matches allowedRoles', () => {
    const req = {
      user: {
        id: 'user-345',
        email: 'admin@hotelpms.local',
        fullName: 'Super Admin',
        role: 'SUPER_ADMIN',
      },
    } as unknown as Request;
    const res = {} as Response;
    const next = vi.fn<NextFunction>();

    requireRole('SUPER_ADMIN', 'MANAGER')(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
