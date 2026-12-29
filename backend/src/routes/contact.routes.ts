import { Router } from 'express';
import { z } from 'zod';
import { ContactMessageModel } from '../models';
import { OFFICIAL_BUSINESS } from '../config/environment';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';
import { createNotification } from '../services/notificationService';

const router = Router();

const contactSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name is required').max(200),
    phone: z.string().min(6, 'Phone number is required').max(40),
    email: z.string().email('Valid email is required'),
    eventType: z.string().min(2, 'Event type is required').max(120),
    eventDate: z.string().optional().nullable(),
    eventLocation: z.string().min(2, 'Event location is required').max(500),
    message: z.string().max(2000).optional().nullable(),
  }),
});

router.post(
  '/',
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const { fullName, phone, email, eventType, eventDate, eventLocation, message } = req.body;

    const lines = [
      `Hello Vivah Photos Bharuch,`,
      `I would like to inquire about photography services.`,
      ``,
      `Full Name: ${fullName}`,
      `Phone: ${phone}`,
      `Email: ${email}`,
      `Event Type: ${eventType}`,
      `Event Date: ${eventDate || 'Not decided yet'}`,
      `Event Location: ${eventLocation}`,
      `Message: ${message || 'Please share package details and availability.'}`,
    ];
    const whatsappUrl = `https://wa.me/${OFFICIAL_BUSINESS.whatsappNumber}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;

    const created = await ContactMessageModel.create({
      fullName,
      phone,
      email,
      eventType,
      eventDate: eventDate || null,
      eventLocation,
      message: message ?? null,
      whatsappUrl,
    });

    await createNotification({
      targetRole: 'admin',
      title: 'New Contact Inquiry',
      message: `${fullName} inquired about ${eventType} (${eventLocation}).`,
      type: 'contact',
      link: '/admin/messages',
    });

    res.status(201).json({
      success: true,
      data: {
        id: String(created._id),
        whatsappUrl,
      },
    });
  })
);

router.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await ContactMessageModel.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: rows.map((r) => ({ ...r, id: String(r._id) })) });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await ContactMessageModel.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    ).lean();
    if (!updated) throw notFound('Inquiry not found');
    res.json({ success: true, data: { id: String(updated._id), status: updated.status } });
  })
);

export default router;
