/**
 * Express route handlers for authentication endpoints.
 */
import { AppError } from '../../errors/AppError.js';
import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE_NAME,
  setRefreshTokenCookie,
} from '../../utils/cookies.js';
import {
  getCurrentStaffUser,
  loginStaff,
  logoutStaff,
  refreshStaffSession,
  registerStaffUser,
} from './auth.service.js';

export async function registerHandler(req, res) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const user = await registerStaffUser(req.user, req.body, req.ip);

  res.status(201).json({
    success: true,
    data: { user },
  });
}

export async function loginHandler(req, res) {
  const session = await loginStaff(req.body, req.ip);
  setRefreshTokenCookie(res, session.rawRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken: session.accessToken,
      user: session.user,
    },
  });
}

export async function refreshHandler(req, res) {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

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

export async function logoutHandler(req, res) {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

  await logoutStaff(rawRefreshToken, req.ip);
  clearRefreshTokenCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function meHandler(req, res) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const user = await getCurrentStaffUser(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
}
