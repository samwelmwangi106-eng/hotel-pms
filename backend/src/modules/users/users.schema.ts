/**
 * Zod validation schemas for staff user administration endpoints.
 */
import { z } from 'zod';
import { STAFF_ROLES } from '../auth/auth.schema';

export const userIdParamSchema = z.object({
  id: z.string().uuid('Valid user ID (UUID) is required'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(STAFF_ROLES),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
