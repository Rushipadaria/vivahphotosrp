import { Router } from 'express';
import { z } from 'zod';
import { BookingModel, ClientModel, EventModel, PaymentModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';
import { logAudit } from '../services/auditService';
import { createNotification } from '../services/notificationService';

const router = Router();
router.use(authenticate, authorize('admin'));

function computePaymentStatus(totalAmount: number, paidAmount: number): 'pending' | 'partial' | 'paid' {
  if (paidAmount <= 0) return 'pending';
  if (paidAmount >= totalAmount && totalAmount > 0) return 'paid';
  return 'partial';
}

function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `VPB-${year}-${rand}`;
}

const bookingSchema = z.object({
  body: z.object({
    clientId: z.string().min(1),
    eventType: z.string().min(2).max(120),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
    eventTime: z.string().max(50).optional().nullable(),
    eventLocation: z.string().min(2).max(500),
    totalAmount: z.coerce.number().min(0),
    advanceAmount: z.coerce.number().min(0).default(0),
    paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'other']).optional().default('cash'),
    bookingStatus: z
      .enum(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'])
      .optional()
      .default('pending'),
    specialInstructions: z.string().max(2000).optional().nullable(),
    services: z
      .array(
        z.object({
          serviceId: z.string().optional().nullable(),
          serviceName: z.string().min(1),
          price: z.coerce.number().min(0).default(0),
        })
      )
      .optional()
      .default([]),
  }),
});

const updateBookingSchema = z.object({
  body: z.object({
    eventType: z.string().min(2).max(120).optional(),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    eventTime: z.string().max(50).optional().nullable(),
    eventLocation: z.string().min(2).max(500).optional(),
    totalAmount: z.coerce.number().min(0).optional(),
    advanceAmount: z.coerce.number().min(0).optional(),
    bookingStatus: z
      .enum(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'])
      .optional(),
    specialInstructions: z.string().max(2000).optional().nullable(),
    services: z
      .array(
        z.object({
          serviceId: z.string().optional().nullable(),
          serviceName: z.string().min(1),
          price: z.coerce.number().min(0).default(0),
        })
      )
      .optional(),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = (req.query.search as string | undefined)?.trim();
    const status = req.query.status as string | undefined;
    const paymentStatus = req.query.paymentStatus as string | undefined;

    const filter: Record<string, unknown> = {};
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ bookingCode: rx }, { clientName: rx }, { eventType: rx }, { eventLocation: rx }];
    }
    if (status && status !== 'all') filter.bookingStatus = status;
    if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;

    const rows = await BookingModel.find(filter).sort({ eventDate: -1, createdAt: -1 }).lean();
    res.json({
      success: true,
      data: rows.map((b) => ({
        id: String(b._id),
        bookingCode: b.bookingCode,
        clientId: String(b.clientId),
        clientName: b.clientName,
        contactNumber: b.contactNumber,
        email: b.email,
        eventType: b.eventType,
        eventDate: b.eventDate,
        eventTime: b.eventTime,
        eventLocation: b.eventLocation,
        totalAmount: b.totalAmount,
        advanceAmount: b.advanceAmount,
        paidAmount: b.paidAmount,
        remainingAmount: b.remainingAmount,
        paymentStatus: b.paymentStatus,
        bookingStatus: b.bookingStatus,
        specialInstructions: b.specialInstructions,
        services: b.services || [],
        createdAt: b.createdAt,
      })),
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const booking = await BookingModel.findById(id).lean();
    if (!booking) throw notFound('Booking not found');

    const [payments, events] = await Promise.all([
      PaymentModel.find({ bookingId: id }).sort({ paymentDate: -1 }).lean(),
      EventModel.find({ bookingId: id }).sort({ eventDate: 1 }).lean(),
    ]);

    res.json({
      success: true,
      data: {
        booking: { ...booking, id: String(booking._id), clientId: String(booking.clientId) },
        services: booking.services || [],
        payments: payments.map((p) => ({ ...p, id: String(p._id) })),
        events: events.map((e) => ({ ...e, id: String(e._id) })),
      },
    });
  })
);

router.post(
  '/',
  validate(bookingSchema),
  asyncHandler(async (req, res) => {
    const {
      clientId,
      eventType,
      eventDate,
      eventTime,
      eventLocation,
      totalAmount,
      advanceAmount,
      paymentMethod,
      bookingStatus,
      specialInstructions,
      services,
    } = req.body;

    const client = await ClientModel.findById(clientId);
    if (!client) throw notFound('Client not found');

    const paidAmount = Math.min(advanceAmount, totalAmount);
    const remainingAmount = Math.max(totalAmount - paidAmount, 0);
    const paymentStatus = computePaymentStatus(totalAmount, paidAmount);
    const bookingCode = generateBookingCode();

    const booking = await BookingModel.create({
      bookingCode,
      clientId: client._id,
      clientName: client.fullName,
      contactNumber: client.phone,
      email: client.email,
      eventType,
      eventDate,
      eventTime: eventTime ?? null,
      eventLocation,
      totalAmount,
      advanceAmount,
      paidAmount,
      remainingAmount,
      paymentStatus,
      bookingStatus,
      specialInstructions: specialInstructions ?? null,
      services,
      createdBy: req.user!.id,
    });

    const evStatus =
      bookingStatus === 'completed'
        ? 'completed'
        : bookingStatus === 'cancelled'
        ? 'cancelled'
        : 'upcoming';

    await EventModel.create({
      bookingId: booking._id,
      clientId: client._id,
      title: `${client.fullName} — ${eventType}`,
      eventType,
      eventDate,
      startTime: eventTime ?? null,
      location: eventLocation,
      status: evStatus,
      notes: specialInstructions ?? null,
    });

    if (paidAmount > 0) {
      await PaymentModel.create({
        bookingId: booking._id,
        clientId: client._id,
        amount: paidAmount,
        paymentType: 'advance',
        paymentMethod,
        paymentDate: new Date().toISOString().slice(0, 10),
        notes: 'Initial advance payment recorded with booking',
        recordedBy: req.user!.id,
      });
    }

    if (client.userId) {
      await createNotification({
        userId: String(client.userId),
        targetRole: 'client',
        title: 'New Booking Created',
        message: `Your ${eventType} booking (${bookingCode}) for ${eventDate} has been recorded.`,
        type: 'booking',
        link: '/client/bookings',
      });
    }

    await logAudit({
      req,
      action: 'BOOKING_CREATED',
      entityType: 'booking',
      entityId: String(booking._id),
      metadata: { bookingCode, totalAmount },
    });

    res.status(201).json({
      success: true,
      data: {
        id: String(booking._id),
        bookingCode: booking.bookingCode,
        clientId: String(booking.clientId),
        clientName: booking.clientName,
        eventType: booking.eventType,
        eventDate: booking.eventDate,
        totalAmount: booking.totalAmount,
        paidAmount: booking.paidAmount,
        remainingAmount: booking.remainingAmount,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
      },
    });
  })
);

router.patch(
  '/:id',
  validate(updateBookingSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const booking = await BookingModel.findById(id);
    if (!booking) throw notFound('Booking not found');

    const {
      eventType,
      eventDate,
      eventTime,
      eventLocation,
      totalAmount,
      advanceAmount,
      bookingStatus,
      specialInstructions,
      services,
    } = req.body;

    if (eventType !== undefined) booking.eventType = eventType;
    if (eventDate !== undefined) booking.eventDate = eventDate;
    if (eventTime !== undefined) booking.eventTime = eventTime;
    if (eventLocation !== undefined) booking.eventLocation = eventLocation;
    if (advanceAmount !== undefined) booking.advanceAmount = advanceAmount;
    if (specialInstructions !== undefined) booking.specialInstructions = specialInstructions;
    if (services !== undefined) booking.services = services;
    if (bookingStatus !== undefined) booking.bookingStatus = bookingStatus;

    if (totalAmount !== undefined) booking.totalAmount = totalAmount;
    booking.remainingAmount = Math.max(booking.totalAmount - booking.paidAmount, 0);
    booking.paymentStatus = computePaymentStatus(booking.totalAmount, booking.paidAmount);

    await booking.save();

    if (bookingStatus) {
      const mappedEventStatus =
        bookingStatus === 'completed'
          ? 'completed'
          : bookingStatus === 'cancelled'
          ? 'cancelled'
          : bookingStatus === 'in_progress'
          ? 'in_progress'
          : 'upcoming';
      await EventModel.updateMany({ bookingId: id }, { status: mappedEventStatus });
    }

    await logAudit({ req, action: 'BOOKING_UPDATED', entityType: 'booking', entityId: String(id) });
    res.json({
      success: true,
      data: {
        id: String(booking._id),
        bookingCode: booking.bookingCode,
        eventType: booking.eventType,
        eventDate: booking.eventDate,
        eventLocation: booking.eventLocation,
        totalAmount: booking.totalAmount,
        paidAmount: booking.paidAmount,
        remainingAmount: booking.remainingAmount,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
      },
    });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const booking = await BookingModel.findByIdAndUpdate(
      id,
      { bookingStatus: 'cancelled' },
      { new: true }
    );
    if (!booking) throw notFound('Booking not found');
    await EventModel.updateMany({ bookingId: id }, { status: 'cancelled' });

    await logAudit({ req, action: 'BOOKING_CANCELLED', entityType: 'booking', entityId: String(id) });
    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      data: { id: String(booking._id), bookingCode: booking.bookingCode },
    });
  })
);

export default router;
