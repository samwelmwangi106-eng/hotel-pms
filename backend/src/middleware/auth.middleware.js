/**
 * Authentication and role-based authorization (RBAC) middleware.
 */
import { AppError } from '../errors/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Verifies the Bearer JWT access token in the Authorization header
 * and populates `req.user` for downstream handlers.
 */
export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role,
    };
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Restricts route access to staff members holding one of the allowed roles.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}
