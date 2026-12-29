import { Router } from 'express';
import { z } from 'zod';
import { ServiceModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler, slugify } from '../utils/helpers';
import { notFound } from '../utils/errors';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const rows = await ServiceModel.find({ isActive: true })
      .sort({ displayOrder: 1, title: 1 })
      .lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

router.get(
  '/all',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await ServiceModel.find().sort({ displayOrder: 1, title: 1 }).lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

const serviceSchema = z.object({
  body: z.object({
    title: z.string().min(2).max(180),
    shortDescription: z.string().min(5).max(600),
    fullDescription: z.string().max(2500).optional().nullable(),
    iconName: z.string().max(80).optional().nullable(),
    category: z.string().max(100).optional().nullable(),
    displayOrder: z.coerce.number().int().optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
});

router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(serviceSchema),
  asyncHandler(async (req, res) => {
    const slug = `${slugify(req.body.title)}-${Date.now().toString(36).slice(-4)}`;
    const created = await ServiceModel.create({ ...req.body, slug });
    res.status(201).json({ success: true, data: created.toJSON() });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await ServiceModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Service not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await ServiceModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Service not found');
    res.json({ success: true, message: 'Service deleted' });
  })
);

export default router;
