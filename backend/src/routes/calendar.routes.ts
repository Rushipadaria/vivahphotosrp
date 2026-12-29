import { Router } from 'express';
import { z } from 'zod';
import { EventModel, BookingModel, EventAssignmentModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const status = req.query.status as string | undefined;

    const filter: Record<string, unknown> = {};
    if (from || to) {
      const dateCond: Record<string, string> = {};
      if (from) dateCond.$gte = from;
      if (to) dateCond.$lte = to;
      filter.eventDate = dateCond;
    }
    if (status && status !== 'all') filter.status = status;

    const eventsRaw = await EventModel.find(filter)
      .populate('bookingId', 'bookingCode')
      .populate('clientId', 'fullName phone')
      .sort({ eventDate: 1, startTime: 1 })
      .lean();

    const events = await Promise.all(
      eventsRaw.map(async (e) => {
        const assigns = await EventAssignmentModel.find({ eventId: e._id })
          .populate('teamMemberId', 'fullName role')
          .lean();
        const bk = e.bookingId as { _id?: unknown; bookingCode?: string } | null;
        const cl = e.clientId as { _id?: unknown; fullName?: string; phone?: string } | null;
        return {
          id: String(e._id),
          bookingId: bk?._id ? String(bk._id) : '',
          clientId: cl?._id ? String(cl._id) : '',
          title: e.title,
          eventType: e.eventType,
          eventDate: e.eventDate,
          startTime: e.startTime,
          endTime: e.endTime,
          location: e.location,
          status: e.status,
          notes: e.notes,
          bookingCode: bk?.bookingCode || '',
          clientName: cl?.fullName || '',
          clientPhone: cl?.phone || '',
          assignments: assigns.map((a) => {
            const tm = a.teamMemberId as { _id?: unknown; fullName?: string; role?: string } | null;
            return {
              assignmentId: String(a._id),
              teamMemberId: tm?._id ? String(tm._id) : '',
              fullName: tm?.fullName || '',
              role: tm?.role || '',
              responsibility: a.responsibility,
            };
          }),
        };
      })
    );

    const conflictMap = new Map<string, string[]>();
    for (const ev of events) {
      for (const a of ev.assignments) {
        const key = `${a.teamMemberId}:${ev.eventDate}`;
        const list = conflictMap.get(key) ?? [];
        list.push(ev.title);
        conflictMap.set(key, list);
      }
    }

    const conflicts: Array<{ date: string; teamMemberId: string; events: string[] }> = [];
    for (const [key, list] of conflictMap.entries()) {
      if (list.length > 1) {
        const [teamMemberId, date] = key.split(':');
        conflicts.push({ date, teamMemberId, events: list });
      }
    }

    res.json({ success: true, data: { events, conflicts } });
  })
);

const createEventSchema = z.object({
  body: z.object({
    bookingId: z.string().min(1),
    title: z.string().min(2).max(200),
    eventType: z.string().min(2).max(120),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().max(20).optional().nullable(),
    endTime: z.string().max(20).optional().nullable(),
    location: z.string().min(2).max(500),
    notes: z.string().max(1500).optional().nullable(),
  }),
});

router.post(
  '/',
  validate(createEventSchema),
  asyncHandler(async (req, res) => {
    const booking = await BookingModel.findById(req.body.bookingId).select('clientId').lean();
    if (!booking) throw notFound('Booking not found');

    const ev = await EventModel.create({
      ...req.body,
      clientId: booking.clientId,
    });
    res.status(201).json({ success: true, data: { ...ev.toJSON() } });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const updated = await EventModel.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
    if (!updated) throw notFound('Event not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

export default router;
