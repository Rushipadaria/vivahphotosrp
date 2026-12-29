import { Router } from 'express';
import { z } from 'zod';
import { PaymentModel, BookingModel, ClientModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { notFound } from '../utils/errors';
import { logAudit } from '../services/auditService';
import { createNotification } from '../services/notificationService';

const router = Router();
router.use(authenticate, authorize('admin'));

const recordPaymentSchema = z.object({
  body: z.object({
    bookingId: z.string().min(1),
    amount: z.coerce.number().positive('Amount must be greater than zero'),
    paymentType: z.enum(['advance', 'partial', 'final']),
    paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
    paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    referenceNumber: z.string().max(120).optional().nullable(),
    notes: z.string().max(1000).optional().nullable(),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const method = req.query.method as string | undefined;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;

    const filter: Record<string, unknown> = {};
    if (method && method !== 'all') filter.paymentMethod = method;
    if (from || to) {
      const dateCond: Record<string, string> = {};
      if (from) dateCond.$gte = from;
      if (to) dateCond.$lte = to;
      filter.paymentDate = dateCond;
    }

    const [payments, bookings] = await Promise.all([
      PaymentModel.find(filter)
        .populate('bookingId', 'bookingCode eventType')
        .populate('clientId', 'fullName')
        .sort({ paymentDate: -1, createdAt: -1 })
        .lean(),
      BookingModel.find({ bookingStatus: { $ne: 'cancelled' } }).sort({ eventDate: 1 }).lean(),
    ]);

    const summary = {
      totalBilled: bookings.reduce((s, b) => s + (b.totalAmount || 0), 0),
      totalCollected: bookings.reduce((s, b) => s + (b.paidAmount || 0), 0),
      totalOutstanding: bookings.reduce((s, b) => s + (b.remainingAmount || 0), 0),
    };

    const outstandingBookings = bookings
      .filter((b) => b.remainingAmount > 0)
      .map((b) => ({
        id: String(b._id),
        bookingCode: b.bookingCode,
        clientName: b.clientName,
        contactNumber: b.contactNumber,
        eventType: b.eventType,
        eventDate: b.eventDate,
        totalAmount: b.totalAmount,
        paidAmount: b.paidAmount,
        remainingAmount: b.remainingAmount,
        paymentStatus: b.paymentStatus,
      }));

    res.json({
      success: true,
      data: {
        summary,
        payments: payments.map((p) => {
          const bk = p.bookingId as { _id?: unknown; bookingCode?: string; eventType?: string } | null;
          const cl = p.clientId as { _id?: unknown; fullName?: string } | null;
          return {
            id: String(p._id),
            bookingId: bk?._id ? String(bk._id) : '',
            clientId: cl?._id ? String(cl._id) : '',
            amount: p.amount,
            paymentType: p.paymentType,
            paymentMethod: p.paymentMethod,
            paymentDate: p.paymentDate,
            referenceNumber: p.referenceNumber,
            notes: p.notes,
            createdAt: p.createdAt,
            bookingCode: bk?.bookingCode || '',
            eventType: bk?.eventType || '',
            clientName: cl?.fullName || '',
          };
        }),
        outstandingBookings,
      },
    });
  })
);

router.post(
  '/',
  validate(recordPaymentSchema),
  asyncHandler(async (req, res) => {
    const { bookingId, amount, paymentType, paymentMethod, paymentDate, referenceNumber, notes } =
      req.body;

    const booking = await BookingModel.findById(bookingId);
    if (!booking) throw notFound('Booking not found');

    const payment = await PaymentModel.create({
      bookingId: booking._id,
      clientId: booking.clientId,
      amount,
      paymentType,
      paymentMethod,
      paymentDate: paymentDate || new Date().toISOString().slice(0, 10),
      referenceNumber: referenceNumber ?? null,
      notes: notes ?? null,
      recordedBy: req.user!.id,
    });

    booking.paidAmount = (booking.paidAmount || 0) + amount;
    booking.remainingAmount = Math.max(booking.totalAmount - booking.paidAmount, 0);
    booking.paymentStatus =
      booking.paidAmount >= booking.totalAmount && booking.totalAmount > 0
        ? 'paid'
        : booking.paidAmount > 0
        ? 'partial'
        : 'pending';
    await booking.save();

    const client = await ClientModel.findById(booking.clientId).select('userId').lean();
    if (client?.userId) {
      await createNotification({
        userId: String(client.userId),
        targetRole: 'client',
        title: 'Payment Received',
        message: `We recorded a payment of ₹${amount.toLocaleString('en-IN')} for booking ${booking.bookingCode}.`,
        type: 'payment',
        link: '/client/payments',
      });
    }

    await logAudit({
      req,
      action: 'PAYMENT_RECORDED',
      entityType: 'payment',
      entityId: String(payment._id),
      metadata: { bookingId, amount, paymentType, paymentMethod },
    });

    res.status(201).json({
      success: true,
      data: {
        id: String(payment._id),
        bookingId: String(payment.bookingId),
        amount: payment.amount,
        paymentType: payment.paymentType,
        paymentMethod: payment.paymentMethod,
        paymentDate: payment.paymentDate,
        referenceNumber: payment.referenceNumber,
        notes: payment.notes,
      },
    });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const deleted = await PaymentModel.findByIdAndDelete(id);
    if (!deleted) throw notFound('Payment record not found');

    const booking = await BookingModel.findById(deleted.bookingId);
    if (booking) {
      const remaining = await PaymentModel.find({ bookingId: booking._id }).select('amount').lean();
      const paid = remaining.reduce((s, p) => s + (p.amount || 0), 0);
      booking.paidAmount = paid;
      booking.remainingAmount = Math.max(booking.totalAmount - paid, 0);
      booking.paymentStatus =
        paid >= booking.totalAmount && booking.totalAmount > 0
          ? 'paid'
          : paid > 0
          ? 'partial'
          : 'pending';
      await booking.save();
    }

    await logAudit({ req, action: 'PAYMENT_DELETED', entityType: 'payment', entityId: String(id) });
    res.json({ success: true, message: 'Payment deleted and balance recalculated' });
  })
);

export default router;
