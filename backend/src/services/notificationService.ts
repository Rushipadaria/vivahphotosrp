import { NotificationModel } from '../models';
import { logger } from '../utils/logger';

interface NotificationInput {
  userId?: string | null;
  targetRole?: 'admin' | 'client' | null;
  title: string;
  message: string;
  type?: 'info' | 'booking' | 'payment' | 'selection' | 'album' | 'contact' | 'warning';
  link?: string | null;
}

export async function createNotification(input: NotificationInput): Promise<void> {
  try {
    await NotificationModel.create({
      userId: input.userId ?? null,
      targetRole: input.targetRole ?? null,
      title: input.title,
      message: input.message,
      type: input.type ?? 'info',
      link: input.link ?? null,
    });
  } catch (err) {
    logger.warn({ err, title: input.title }, 'Failed to create notification');
  }
}
