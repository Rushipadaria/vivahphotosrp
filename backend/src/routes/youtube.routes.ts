import { Router } from 'express';
import { z } from 'zod';
import { YouTubeVideoModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler, extractYouTubeVideoId } from '../utils/helpers';
import { badRequest, notFound } from '../utils/errors';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter: Record<string, unknown> = { isPublished: true };
    if (req.query.featured === 'true') filter.isFeatured = true;
    const rows = await YouTubeVideoModel.find(filter).sort({ displayOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

router.get(
  '/all',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await YouTubeVideoModel.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

const videoSchema = z.object({
  body: z.object({
    youtubeUrl: z.string().min(5, 'YouTube URL is required'),
    title: z.string().min(2).max(200),
    description: z.string().max(1000).optional().nullable(),
    category: z.string().max(100).optional().nullable(),
    isFeatured: z.boolean().optional().default(false),
    isPublished: z.boolean().optional().default(true),
    displayOrder: z.coerce.number().int().optional().default(0),
  }),
});

router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(videoSchema),
  asyncHandler(async (req, res) => {
    const videoId = extractYouTubeVideoId(req.body.youtubeUrl);
    if (!videoId) {
      throw badRequest('Could not extract a valid YouTube video ID from the provided URL');
    }
    const created = await YouTubeVideoModel.create({ ...req.body, videoId });
    res.status(201).json({ success: true, data: created.toJSON() });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const update: Record<string, unknown> = { ...req.body };
    if (req.body.youtubeUrl) {
      const videoId = extractYouTubeVideoId(req.body.youtubeUrl);
      if (!videoId) throw badRequest('Invalid YouTube URL');
      update.videoId = videoId;
    }
    const updated = await YouTubeVideoModel.findByIdAndUpdate(req.params.id, update, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Video not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await YouTubeVideoModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Video not found');
    res.json({ success: true, message: 'Video deleted' });
  })
);

export default router;
