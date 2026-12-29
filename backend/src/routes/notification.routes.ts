import { Router } from 'express';
import { NotificationModel } from '../models';
import { authenticate } from '../middleware/authenticate';
import { asyncHandler } from '../utils/helpers';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter =
      req.user!.role === 'admin'
        ? { $or: [{ targetRole: 'admin' }, { userId: req.user!.id }] }
        : { userId: req.user!.id };

    const rows = await NotificationModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({
      success: true,
      data: rows.map((r) => ({
        id: String(r._id),
        title: r.title,
        message: r.message,
        type: r.type,
        link: r.link,
        isRead: r.isRead,
        createdAt: r.createdAt,
      })),
    });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const filter =
      req.user!.role === 'admin'
        ? { $or: [{ targetRole: 'admin' }, { userId: req.user!.id }] }
        : { userId: req.user!.id };

    await NotificationModel.updateMany(filter, { isRead: true });
    res.json({ success: true, message: 'All notifications marked as read' });
  })
);

export default router;
