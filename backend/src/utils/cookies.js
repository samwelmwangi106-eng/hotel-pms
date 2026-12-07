/**
 * HTTP-only, secure cookie configuration helpers for refresh token storage.
 */
import { env } from '../config/env.js';

export const REFRESH_TOKEN_COOKIE_NAME = 'hotel_pms_refresh_token';

function getBaseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/auth',
  };
}

export function setRefreshTokenCookie(res, rawToken) {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, rawToken, {
    ...getBaseCookieOptions(),
    maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshTokenCookie(res) {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, getBaseCookieOptions());
}
