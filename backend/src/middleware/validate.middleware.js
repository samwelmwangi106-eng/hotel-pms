/**
 * Zod request validation middleware for body, params, and query inputs.
 */
import { AppError } from '../errors/AppError.js';

export function validateRequest(schema, target = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message,
      }));
      next(
        new AppError(
          'Request validation failed.',
          400,
          'VALIDATION_ERROR',
          issues
        )
      );
      return;
    }

    req[target] = parsed.data;
    next();
  };
}
