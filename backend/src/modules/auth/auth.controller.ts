/**
 * Express route handlers for authentication endpoints.
 */
import type { Request, Response } from 'express';
import { AppError } from '../../errors/AppError';
import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE_NAME,
  setRefreshTokenCookie,
} from '../../utils/cookies';
import type { LoginInput, RegisterInput } from './auth.schema';
import {
  getCurrentStaffUser,
  loginStaff,
  logoutStaff,
  refreshStaffSession,
  registerStaffUser,
} from './auth.service';

export async function registerHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const user = await registerStaffUser(
    req.user,
    req.body as RegisterInput,
    req.ip
  );

  res.status(201).json({
    success: true,
    data: { user },
  });
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const session = await loginStaff(req.body as LoginInput, req.ip);
  setRefreshTokenCookie(res, session.rawRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken: session.accessToken,
      user: session.user,
    },
  });
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] as
    | string
    | undefined;

  const session = await refreshStaffSession(rawRefreshToken, req.ip);
  setRefreshTokenCookie(res, session.rawRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken: session.accessToken,
      user: session.user,
    },
  });
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] as
    | string
    | undefined;

  await logoutStaff(rawRefreshToken, req.ip);
  clearRefreshTokenCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const user = await getCurrentStaffUser(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
}
