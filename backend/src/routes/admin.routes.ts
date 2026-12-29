import { Router } from 'express';
import {
  BookingModel,
  ClientModel,
  PaymentModel,
  EventModel,
  AlbumModel,
  NotificationModel,
  ContactMessageModel,
  AuditLogModel,
} from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { asyncHandler } from '../utils/helpers';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);

    const [
      bookings,
      totalClients,
      activeClients,
      monthPayments,
      recentBookings,
      upcomingEvents,
      submittedAlbums,
      openAlbums,
      unreadNotifications,
      newContactMessages,
    ] = await Promise.all([
      BookingModel.find().lean(),
      ClientModel.countDocuments(),
      ClientModel.countDocuments({ isActive: true }),
      PaymentModel.find({ paymentDate: { $regex: `^${monthPrefix}` } }).select('amount').lean(),
      BookingModel.find().sort({ createdAt: -1 }).limit(8).lean(),
      EventModel.find({ eventDate: { $gte: today }, status: { $ne: 'cancelled' } })
        .populate('bookingId', 'bookingCode')
        .populate('clientId', 'fullName')
        .sort({ eventDate: 1, startTime: 1 })
        .limit(10)
        .lean(),
      AlbumModel.countDocuments({ selectionStatus: 'submitted' }),
      AlbumModel.countDocuments({ selectionStatus: { $in: ['open', 'reopened'] } }),
      NotificationModel.countDocuments({ targetRole: 'admin', isRead: false }),
      ContactMessageModel.countDocuments({ status: 'new' }),
    ]);

    const nonCancelled = bookings.filter((b) => b.bookingStatus !== 'cancelled');
    const totalBookings = bookings.length;
    const upcomingBookings = bookings.filter(
      (b) =>
        ['pending', 'confirmed', 'in_progress'].includes(b.bookingStatus) && b.eventDate >= today
    ).length;
    const completedEvents = bookings.filter((b) => b.bookingStatus === 'completed').length;
    const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'cancelled').length;
    const pendingPayments = nonCancelled.reduce((sum, b) => sum + (b.remainingAmount || 0), 0);
    const totalRevenue = nonCancelled.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
    const paymentsThisMonth = monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalBookings,
          upcomingBookings,
          completedEvents,
          cancelledBookings,
          pendingPayments,
          totalRevenue,
          totalClients,
          activeClients,
          paymentsThisMonth,
          submittedAlbums,
          openAlbums,
          unreadNotifications,
          newContactMessages,
        },
        recentBookings: recentBookings.map((b) => ({
          id: String(b._id),
          bookingCode: b.bookingCode,
          clientName: b.clientName,
          eventType: b.eventType,
          eventDate: b.eventDate,
          eventLocation: b.eventLocation,
          totalAmount: b.totalAmount,
          paidAmount: b.paidAmount,
          remainingAmount: b.remainingAmount,
          bookingStatus: b.bookingStatus,
          paymentStatus: b.paymentStatus,
          createdAt: b.createdAt,
        })),
        upcomingEvents: upcomingEvents.map((e) => ({
          id: String(e._id),
          title: e.title,
          eventType: e.eventType,
          eventDate: e.eventDate,
          startTime: e.startTime,
          endTime: e.endTime,
          location: e.location,
          status: e.status,
          bookingCode: (e.bookingId as { bookingCode?: string } | null)?.bookingCode || '',
          clientName: (e.clientId as { fullName?: string } | null)?.fullName || '',
        })),
      },
    });
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const rows = await AuditLogModel.find().sort({ createdAt: -1 }).limit(limit).lean();
    res.json({
      success: true,
      data: rows.map((r) => ({
        id: String(r._id),
        userEmail: r.userEmail,
        userRole: r.userRole,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        metadata: r.metadata,
        ipAddress: r.ipAddress,
        createdAt: r.createdAt,
      })),
    });
  })
);

export default router;
