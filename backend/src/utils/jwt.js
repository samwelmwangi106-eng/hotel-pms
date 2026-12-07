/**
 * JWT access token helpers and cryptographically random refresh token utilities.
 * Refresh tokens are stored in PostgreSQL only as HMAC-SHA256 hashes.
 */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

export function signAccessToken(payload) {
  const tokenPayload = {
    ...payload,
    type: 'access',
  };

  return jwt.sign(tokenPayload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: 'hotel-pms-api',
    audience: 'hotel-pms-staff',
  });
}

export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'hotel-pms-api',
      audience: 'hotel-pms-staff',
    });

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.type !== 'access' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.fullName !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new AppError('Invalid access token payload.', 401, 'INVALID_TOKEN');
    }

    return decoded;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired access token.', 401, 'INVALID_TOKEN');
  }
}

export function generateRefreshToken() {
  const rawToken = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );

  return { rawToken, tokenHash, expiresAt };
}

export function hashRefreshToken(rawToken) {
  return crypto
    .createHmac('sha256', env.JWT_REFRESH_SECRET)
    .update(rawToken)
    .digest('hex');
}
