/**
 * Audit logging service recording sensitive staff authentication and user lifecycle events.
 */
import { prisma } from '../../config/prisma.js';

export async function recordAuditLog(input) {
  await prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
