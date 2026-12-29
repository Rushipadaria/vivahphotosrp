import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import {
  ClientModel,
  UserModel,
  BookingModel,
  PaymentModel,
  AlbumModel,
  MediaFileModel,
  PhotoSelectionModel,
  NotificationModel,
} from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { badRequest, conflict, notFound } from '../utils/errors';
import { logAudit } from '../services/auditService';

const router = Router();

// --- Client Portal Self Endpoints ---
router.get(
  '/me/overview',
  authenticate,
  authorize('client'),
  asyncHandler(async (req, res) => {
    const clientId = req.user!.clientId;
    if (!clientId) throw notFound('Client profile not linked to this account');

    const [client, bookings, albumsRaw, notifications] = await Promise.all([
      ClientModel.findById(clientId).lean(),
      BookingModel.find({ clientId }).sort({ eventDate: -1 }).lean(),
      AlbumModel.find({ clientId, isPublished: true }).sort({ createdAt: -1 }).lean(),
      NotificationModel.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const nonCancelled = bookings.filter((b) => b.bookingStatus !== 'cancelled');
    const paymentSummary = {
      totalCost: nonCancelled.reduce((s, b) => s + (b.totalAmount || 0), 0),
      totalPaid: nonCancelled.reduce((s, b) => s + (b.paidAmount || 0), 0),
      totalRemaining: nonCancelled.reduce((s, b) => s + (b.remainingAmount || 0), 0),
    };

    const albums = await Promise.all(
      albumsRaw.map(async (a) => {
        const [photoCount, videoCount, selectedCount] = await Promise.all([
          MediaFileModel.countDocuments({ albumId: a._id, mediaType: 'photo' }),
          MediaFileModel.countDocuments({ albumId: a._id, mediaType: 'video' }),
          PhotoSelectionModel.countDocuments({ albumId: a._id, status: 'selected' }),
        ]);
        return {
          id: String(a._id),
          title: a.title,
          description: a.description,
          selectionStatus: a.selectionStatus,
          allowDownloads: a.allowDownloads,
          allowSelection: a.allowSelection,
          photoCount,
          videoCount,
          selectedCount,
        };
      })
    );

    res.json({
      success: true,
      data: {
        client: client
          ? {
              id: String(client._id),
              fullName: client.fullName,
              email: client.email,
              phone: client.phone,
              alternatePhone: client.alternatePhone,
              address: client.address,
              city: client.city,
              country: client.country,
              isActive: client.isActive,
            }
          : null,
        bookings: bookings.map((b) => ({
          id: String(b._id),
          bookingCode: b.bookingCode,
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
        })),
        paymentSummary,
        albums,
        notifications: notifications.map((n) => ({
          id: String(n._id),
          title: n.title,
          message: n.message,
          type: n.type,
          isRead: n.isRead,
          createdAt: n.createdAt,
        })),
      },
    });
  })
);

router.get(
  '/me/bookings',
  authenticate,
  authorize('client'),
  asyncHandler(async (req, res) => {
    const clientId = req.user!.clientId;
    if (!clientId) throw notFound('Client profile not found');

    const bookings = await BookingModel.find({ clientId }).sort({ eventDate: -1 }).lean();
    res.json({
      success: true,
      data: bookings.map((b) => ({
        id: String(b._id),
        bookingCode: b.bookingCode,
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
      })),
    });
  })
);

router.get(
  '/me/payments',
  authenticate,
  authorize('client'),
  asyncHandler(async (req, res) => {
    const clientId = req.user!.clientId;
    if (!clientId) throw notFound('Client profile not found');

    const [bookings, payments] = await Promise.all([
      BookingModel.find({ clientId, bookingStatus: { $ne: 'cancelled' } }).lean(),
      PaymentModel.find({ clientId })
        .populate('bookingId', 'bookingCode eventType')
        .sort({ paymentDate: -1, createdAt: -1 })
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalCost: bookings.reduce((s, b) => s + (b.totalAmount || 0), 0),
          totalAdvance: bookings.reduce((s, b) => s + (b.advanceAmount || 0), 0),
          totalPaid: bookings.reduce((s, b) => s + (b.paidAmount || 0), 0),
          pendingBalance: bookings.reduce((s, b) => s + (b.remainingAmount || 0), 0),
        },
        history: payments.map((p) => {
          const bk = p.bookingId as { bookingCode?: string; eventType?: string } | null;
          return {
            id: String(p._id),
            amount: p.amount,
            paymentType: p.paymentType,
            paymentMethod: p.paymentMethod,
            paymentDate: p.paymentDate,
            referenceNumber: p.referenceNumber,
            notes: p.notes,
            bookingCode: bk?.bookingCode || '',
            eventType: bk?.eventType || '',
          };
        }),
      },
    });
  })
);

const updateSelfProfileSchema = z.object({
  body: z.object({
    phone: z.string().min(6).max(40).optional(),
    alternatePhone: z.string().max(40).optional().nullable(),
    address: z.string().max(500).optional().nullable(),
    city: z.string().max(120).optional().nullable(),
    country: z.string().max(100).optional().nullable(),
  }),
});

router.patch(
  '/me/profile',
  authenticate,
  authorize('client'),
  validate(updateSelfProfileSchema),
  asyncHandler(async (req, res) => {
    const clientId = req.user!.clientId;
    if (!clientId) throw notFound('Client profile not found');

    const update: Record<string, unknown> = {};
    for (const k of ['phone', 'alternatePhone', 'address', 'city', 'country'] as const) {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    }

    const updated = await ClientModel.findByIdAndUpdate(clientId, update, { new: true }).lean();
    if (req.body.phone) {
      await UserModel.findByIdAndUpdate(req.user!.id, { phone: req.body.phone });
    }
    res.json({ success: true, data: updated ? { ...updated, id: String(updated._id) } : null });
  })
);

// --- Admin Client Management ---
router.use(authenticate, authorize('admin'));

const createClientSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(200),
    email: z.string().email(),
    phone: z.string().min(6).max(40),
    alternatePhone: z.string().max(40).optional().nullable(),
    address: z.string().max(500).optional().nullable(),
    city: z.string().max(120).optional().nullable(),
    country: z.string().max(100).optional().default('India'),
    notes: z.string().max(2000).optional().nullable(),
    password: z.string().min(8).optional(),
  }),
});

const updateClientSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(200).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(6).max(40).optional(),
    alternatePhone: z.string().max(40).optional().nullable(),
    address: z.string().max(500).optional().nullable(),
    city: z.string().max(120).optional().nullable(),
    country: z.string().max(100).optional().nullable(),
    notes: z.string().max(2000).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});

const setCredentialsSchema = z.object({
  body: z.object({
    email: z.string().email().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = (req.query.search as string | undefined)?.trim();
    const status = req.query.status as string | undefined;

    const filter: Record<string, unknown> = {};
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }, { city: rx }];
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const clients = await ClientModel.find(filter).sort({ createdAt: -1 }).lean();
    const enriched = await Promise.all(
      clients.map(async (c) => {
        const [bookings, albumCount] = await Promise.all([
          BookingModel.find({ clientId: c._id }).select('remainingAmount bookingStatus').lean(),
          AlbumModel.countDocuments({ clientId: c._id }),
        ]);
        const pendingBalance = bookings
          .filter((b) => b.bookingStatus !== 'cancelled')
          .reduce((s, b) => s + (b.remainingAmount || 0), 0);
        return {
          id: String(c._id),
          userId: c.userId ? String(c.userId) : null,
          fullName: c.fullName,
          email: c.email,
          phone: c.phone,
          alternatePhone: c.alternatePhone,
          address: c.address,
          city: c.city,
          country: c.country,
          notes: c.notes,
          isActive: c.isActive,
          hasLogin: Boolean(c.userId),
          bookingCount: bookings.length,
          albumCount,
          pendingBalance,
          createdAt: c.createdAt,
        };
      })
    );

    res.json({ success: true, data: enriched });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const client = await ClientModel.findById(id).lean();
    if (!client) throw notFound('Client not found');

    const [bookings, albums, payments] = await Promise.all([
      BookingModel.find({ clientId: id }).sort({ eventDate: -1 }).lean(),
      AlbumModel.find({ clientId: id }).sort({ createdAt: -1 }).lean(),
      PaymentModel.find({ clientId: id }).populate('bookingId', 'bookingCode').sort({ paymentDate: -1 }).lean(),
    ]);

    res.json({
      success: true,
      data: {
        client: { ...client, id: String(client._id), hasLogin: Boolean(client.userId) },
        bookings: bookings.map((b) => ({ ...b, id: String(b._id) })),
        albums: albums.map((a) => ({ ...a, id: String(a._id) })),
        payments: payments.map((p) => ({
          id: String(p._id),
          amount: p.amount,
          paymentType: p.paymentType,
          paymentMethod: p.paymentMethod,
          paymentDate: p.paymentDate,
          referenceNumber: p.referenceNumber,
          notes: p.notes,
          bookingCode: (p.bookingId as { bookingCode?: string } | null)?.bookingCode || '',
        })),
      },
    });
  })
);

router.post(
  '/',
  validate(createClientSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, phone, alternatePhone, address, city, country, notes, password } =
      req.body;
    const lowerEmail = email.toLowerCase();

    let userId = null;
    if (password) {
      const existing = await UserModel.findOne({ email: lowerEmail });
      if (existing) throw conflict('A user account with this email already exists');
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await UserModel.create({
        email: lowerEmail,
        passwordHash,
        fullName,
        role: 'client',
        phone,
        isActive: true,
      });
      userId = user._id;
    }

    const client = await ClientModel.create({
      userId,
      fullName,
      email: lowerEmail,
      phone,
      alternatePhone: alternatePhone ?? null,
      address: address ?? null,
      city: city ?? null,
      country: country ?? 'India',
      notes: notes ?? null,
    });

    await logAudit({
      req,
      action: 'CLIENT_CREATED',
      entityType: 'client',
      entityId: String(client._id),
      metadata: { fullName, email: lowerEmail },
    });

    res.status(201).json({
      success: true,
      data: {
        id: String(client._id),
        fullName: client.fullName,
        email: client.email,
        phone: client.phone,
        city: client.city,
        country: client.country,
        isActive: client.isActive,
        hasLogin: Boolean(userId),
      },
    });
  })
);

router.patch(
  '/:id',
  validate(updateClientSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const update: Record<string, unknown> = { ...req.body };
    if (update.email) update.email = String(update.email).toLowerCase();

    const updated = await ClientModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!updated) throw notFound('Client not found');

    if (updated.userId) {
      const userUpdate: Record<string, unknown> = {};
      if (req.body.isActive !== undefined) userUpdate.isActive = req.body.isActive;
      if (req.body.fullName) userUpdate.fullName = req.body.fullName;
      if (req.body.phone) userUpdate.phone = req.body.phone;
      if (Object.keys(userUpdate).length) {
        await UserModel.findByIdAndUpdate(updated.userId, userUpdate);
      }
    }

    await logAudit({ req, action: 'CLIENT_UPDATED', entityType: 'client', entityId: String(id) });
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.post(
  '/:id/credentials',
  validate(setCredentialsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const client = await ClientModel.findById(id);
    if (!client) throw notFound('Client not found');

    const loginEmail = (req.body.email ?? client.email).toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 12);

    if (client.userId) {
      await UserModel.findByIdAndUpdate(client.userId, {
        email: loginEmail,
        passwordHash,
        isActive: true,
      });
    } else {
      const existing = await UserModel.findOne({ email: loginEmail });
      if (existing) throw conflict('A user account with this email already exists');
      const user = await UserModel.create({
        email: loginEmail,
        passwordHash,
        fullName: client.fullName,
        role: 'client',
        phone: client.phone,
        isActive: true,
      });
      client.set('userId', user._id);
      await client.save();
    }

    await logAudit({
      req,
      action: 'CLIENT_CREDENTIALS_SET',
      entityType: 'client',
      entityId: String(id),
    });
    res.json({ success: true, message: 'Client portal credentials saved successfully' });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const bookingCount = await BookingModel.countDocuments({ clientId: id });
    if (bookingCount > 0) {
      throw badRequest('Cannot delete client with existing bookings. Deactivate the client instead.');
    }
    const deleted = await ClientModel.findByIdAndDelete(id);
    if (!deleted) throw notFound('Client not found');
    if (deleted.userId) {
      await UserModel.findByIdAndDelete(deleted.userId);
    }

    await logAudit({ req, action: 'CLIENT_DELETED', entityType: 'client', entityId: String(id) });
    res.json({ success: true, message: 'Client deleted successfully' });
  })
);

export default router;
