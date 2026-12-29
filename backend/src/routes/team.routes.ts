import { Router } from 'express';
import { z } from 'zod';
import { TeamMemberModel, EventAssignmentModel, EventModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';

const router = Router();
router.use(authenticate, authorize('admin'));

const memberSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(200),
    role: z.enum(['photographer', 'videographer', 'drone_operator', 'editor', 'support_staff']),
    phone: z.string().max(40).optional().nullable(),
    email: z.string().email().optional().nullable().or(z.literal('')),
    specialization: z.string().max(300).optional().nullable(),
    equipmentNotes: z.string().max(500).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});

const assignSchema = z.object({
  body: z.object({
    eventId: z.string().min(1),
    teamMemberId: z.string().min(1),
    responsibility: z.string().min(2).max(200),
    notes: z.string().max(500).optional().nullable(),
  }),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const members = await TeamMemberModel.find().sort({ isActive: -1, fullName: 1 }).lean();
    const enriched = await Promise.all(
      members.map(async (m) => ({
        id: String(m._id),
        fullName: m.fullName,
        role: m.role,
        phone: m.phone,
        email: m.email,
        specialization: m.specialization,
        equipmentNotes: m.equipmentNotes,
        isActive: m.isActive,
        assignmentCount: await EventAssignmentModel.countDocuments({ teamMemberId: m._id }),
      }))
    );
    res.json({ success: true, data: enriched });
  })
);

router.post(
  '/',
  validate(memberSchema),
  asyncHandler(async (req, res) => {
    const created = await TeamMemberModel.create({
      ...req.body,
      email: req.body.email || null,
    });
    res.status(201).json({ success: true, data: created.toJSON() });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const updated = await TeamMemberModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Team member not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await TeamMemberModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Team member not found');
    await EventAssignmentModel.deleteMany({ teamMemberId: req.params.id });
    res.json({ success: true, message: 'Team member removed' });
  })
);

router.get(
  '/assignments',
  asyncHandler(async (_req, res) => {
    const rows = await EventAssignmentModel.find()
      .populate('teamMemberId', 'fullName role')
      .populate('eventId', 'title location status')
      .populate('bookingId', 'bookingCode')
      .sort({ assignedDate: -1 })
      .lean();
    res.json({
      success: true,
      data: rows.map((r) => {
        const tm = r.teamMemberId as { _id?: unknown; fullName?: string; role?: string } | null;
        const ev = r.eventId as { _id?: unknown; title?: string; location?: string; status?: string } | null;
        const bk = r.bookingId as { _id?: unknown; bookingCode?: string } | null;
        return {
          id: String(r._id),
          eventId: ev?._id ? String(ev._id) : '',
          bookingId: bk?._id ? String(bk._id) : '',
          teamMemberId: tm?._id ? String(tm._id) : '',
          responsibility: r.responsibility,
          assignedDate: r.assignedDate,
          notes: r.notes,
          memberName: tm?.fullName || '',
          memberRole: tm?.role || '',
          eventTitle: ev?.title || '',
          eventLocation: ev?.location || '',
          eventStatus: ev?.status || '',
          bookingCode: bk?.bookingCode || '',
        };
      }),
    });
  })
);

router.post(
  '/assignments',
  validate(assignSchema),
  asyncHandler(async (req, res) => {
    const { eventId, teamMemberId, responsibility, notes } = req.body;
    const event = await EventModel.findById(eventId).lean();
    if (!event) throw notFound('Event not found');

    const conflicts = await EventAssignmentModel.find({
      teamMemberId,
      assignedDate: event.eventDate,
      eventId: { $ne: eventId },
    })
      .populate('eventId', 'title')
      .lean();

    const saved = await EventAssignmentModel.findOneAndUpdate(
      { eventId, teamMemberId },
      {
        eventId,
        bookingId: event.bookingId,
        teamMemberId,
        responsibility,
        assignedDate: event.eventDate,
        notes: notes ?? null,
      },
      { upsert: true, new: true }
    );

    const titles = conflicts
      .map((c) => (c.eventId as { title?: string } | null)?.title)
      .filter(Boolean);

    res.status(201).json({
      success: true,
      data: saved.toJSON(),
      warning:
        titles.length > 0
          ? `Staff member is already assigned on this date to: ${titles.join(', ')}`
          : null,
    });
  })
);

router.delete(
  '/assignments/:assignmentId',
  asyncHandler(async (req, res) => {
    const deleted = await EventAssignmentModel.findByIdAndDelete(req.params.assignmentId);
    if (!deleted) throw notFound('Assignment not found');
    res.json({ success: true, message: 'Assignment removed' });
  })
);

export default router;
