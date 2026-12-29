import { Request } from 'express';
import { AuditLogModel } from '../models';
import { logger } from '../utils/logger';

interface AuditInput {
  req?: Request;
  userId?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

export async function logAudit(input: AuditInput): Promise<void> {
  try {
    const userId = input.userId ?? input.req?.user?.id ?? null;
    const userEmail = input.userEmail ?? input.req?.user?.email ?? null;
    const userRole = input.userRole ?? input.req?.user?.role ?? null;
    const ipAddress =
      input.req?.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      input.req?.socket?.remoteAddress ||
      null;

    await AuditLogModel.create({
      userId: userId || null,
      userEmail,
      userRole,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? {},
      ipAddress,
    });
  } catch (err) {
    logger.warn({ err, action: input.action }, 'Failed to write audit log');
  }
}
