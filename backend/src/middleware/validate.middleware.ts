/**
 * Zod request validation middleware for body, params, and query inputs.
 */
import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/AppError';

type RequestTarget = 'body' | 'params' | 'query';

export function validateRequest<T>(
  schema: ZodType<T>,
  target: RequestTarget = 'body'
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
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

    (req as unknown as Record<RequestTarget, T>)[target] = parsed.data;
    next();
  };
}
