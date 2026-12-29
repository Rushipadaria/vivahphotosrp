import { Router } from 'express';
import crypto from 'crypto';
import path from 'path';
import { PortfolioItemModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { imageUpload } from '../middleware/upload';
import { asyncHandler, slugify } from '../utils/helpers';
import { badRequest, notFound } from '../utils/errors';
import {
  putObject,
  getObjectStream,
  deleteObject,
  processImageWithThumbnail,
} from '../services/storageService';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const category = (req.query.category as string | undefined)?.trim();
    const featured = req.query.featured === 'true';

    const filter: Record<string, unknown> = { isApproved: true };
    if (category && category !== 'All') filter.category = category;
    if (featured) filter.isFeatured = true;

    const rows = await PortfolioItemModel.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: rows.map((r) => ({
        id: String(r._id),
        title: r.title,
        category: r.category,
        description: r.description,
        location: r.location,
        isFeatured: r.isFeatured,
        displayOrder: r.displayOrder,
        createdAt: r.createdAt,
        imageUrl: `/api/portfolio/${r._id}/image`,
        thumbnailUrl: `/api/portfolio/${r._id}/thumbnail`,
      })),
    });
  })
);

router.get(
  '/:id/image',
  asyncHandler(async (req, res) => {
    const item = await PortfolioItemModel.findById(req.params.id).lean();
    if (!item || !item.isApproved) throw notFound('Portfolio image not found');
    const stream = await getObjectStream(item.storageKey);
    res.setHeader('Content-Type', item.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    stream.pipe(res);
  })
);

router.get(
  '/:id/thumbnail',
  asyncHandler(async (req, res) => {
    const item = await PortfolioItemModel.findById(req.params.id).lean();
    if (!item || !item.isApproved) throw notFound('Portfolio thumbnail not found');
    const key = item.thumbnailKey || item.storageKey;
    const stream = await getObjectStream(key);
    res.setHeader('Content-Type', item.thumbnailKey ? 'image/webp' : item.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    stream.pipe(res);
  })
);

router.get(
  '/all',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await PortfolioItemModel.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
    res.json({
      success: true,
      data: rows.map((r) => ({
        id: String(r._id),
        title: r.title,
        category: r.category,
        description: r.description,
        location: r.location,
        isFeatured: r.isFeatured,
        isApproved: r.isApproved,
        displayOrder: r.displayOrder,
        createdAt: r.createdAt,
        imageUrl: `/api/portfolio/${r._id}/admin-image`,
        thumbnailUrl: `/api/portfolio/${r._id}/admin-image?thumb=1`,
      })),
    });
  })
);

router.get(
  '/:id/admin-image',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const item = await PortfolioItemModel.findById(req.params.id).lean();
    if (!item) throw notFound('Portfolio item not found');
    const useThumb = req.query.thumb === '1' && item.thumbnailKey;
    const stream = await getObjectStream(useThumb ? item.thumbnailKey! : item.storageKey);
    res.setHeader('Content-Type', useThumb ? 'image/webp' : item.mimeType);
    stream.pipe(res);
  })
);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  imageUpload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest('Image file is required');
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || 'Wedding').trim();
    const description = req.body.description ? String(req.body.description).trim() : null;
    const location = req.body.location ? String(req.body.location).trim() : null;
    const isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    const isApproved = req.body.isApproved === 'true' || req.body.isApproved === true;

    if (!title) throw badRequest('Title is required');

    const uid = crypto.randomUUID();
    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const catSlug = slugify(category) || 'general';
    const storageKey = `portfolio/${catSlug}/${uid}${ext}`;
    const thumbKey = `portfolio/${catSlug}/thumb_${uid}.webp`;

    const { thumbnail } = await processImageWithThumbnail(req.file.buffer);
    await Promise.all([
      putObject(storageKey, req.file.buffer, req.file.mimetype),
      putObject(thumbKey, thumbnail, 'image/webp'),
    ]);

    const item = await PortfolioItemModel.create({
      title,
      category,
      description,
      location,
      storageKey,
      thumbnailKey: thumbKey,
      mimeType: req.file.mimetype,
      isFeatured,
      isApproved,
      createdBy: req.user!.id,
    });

    res.status(201).json({ success: true, data: item.toJSON() });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await PortfolioItemModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Portfolio item not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await PortfolioItemModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Portfolio item not found');
    await Promise.all([deleteObject(deleted.storageKey), deleteObject(deleted.thumbnailKey)]);
    res.json({ success: true, message: 'Portfolio item deleted' });
  })
);

export default router;
