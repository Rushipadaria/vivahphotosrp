import { Router } from 'express';
import { z } from 'zod';
import { CmsSectionModel, TestimonialModel } from '../models';
import { OFFICIAL_BUSINESS } from '../config/environment';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';

const router = Router();

router.get(
  '/public',
  asyncHandler(async (_req, res) => {
    const [sectionsRaw, testimonialsRaw] = await Promise.all([
      CmsSectionModel.find().lean(),
      TestimonialModel.find({ isPublished: true }).sort({ displayOrder: 1, createdAt: -1 }).lean(),
    ]);

    const sections: Record<string, { title: string; content: unknown }> = {};
    for (const s of sectionsRaw) {
      sections[s.key] = { title: s.title, content: s.content };
    }

    res.json({
      success: true,
      data: {
        business: OFFICIAL_BUSINESS,
        sections,
        testimonials: testimonialsRaw.map((t) => ({ ...t, id: String(t._id) })),
      },
    });
  })
);

const upsertSectionSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200),
    content: z.record(z.unknown()),
  }),
});

router.put(
  '/sections/:key',
  authenticate,
  authorize('admin'),
  validate(upsertSectionSchema),
  asyncHandler(async (req, res) => {
    const key = String(req.params.key);
    const saved = await CmsSectionModel.findOneAndUpdate(
      { key },
      { key, title: req.body.title, content: req.body.content, updatedBy: req.user!.id },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: saved.toJSON() });
  })
);

router.get(
  '/testimonials/all',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await TestimonialModel.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

const testimonialSchema = z.object({
  body: z.object({
    clientName: z.string().min(2).max(160),
    eventType: z.string().max(120).optional().nullable(),
    location: z.string().max(120).optional().nullable(),
    quote: z.string().min(5).max(1500),
    rating: z.coerce.number().int().min(1).max(5).optional().default(5),
    isPublished: z.boolean().optional().default(false),
    displayOrder: z.coerce.number().int().optional().default(0),
  }),
});

router.post(
  '/testimonials',
  authenticate,
  authorize('admin'),
  validate(testimonialSchema),
  asyncHandler(async (req, res) => {
    const created = await TestimonialModel.create(req.body);
    res.status(201).json({ success: true, data: created.toJSON() });
  })
);

router.patch(
  '/testimonials/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await TestimonialModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Testimonial not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.delete(
  '/testimonials/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await TestimonialModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Testimonial not found');
    res.json({ success: true, message: 'Testimonial deleted' });
  })
);

export default router;
