import { Router } from 'express';
import crypto from 'crypto';
import path from 'path';
import { z } from 'zod';
import { AlbumModel, ClientModel, MediaFileModel, PhotoSelectionModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { validate } from '../middleware/errorHandler';
import { imageUpload } from '../middleware/upload';
import { asyncHandler } from '../utils/helpers';
import { badRequest, forbidden, notFound } from '../utils/errors';
import { putObject, getObjectStream, deleteObject } from '../services/storageService';
import { logAudit } from '../services/auditService';
import { createNotification } from '../services/notificationService';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const isAdmin = req.user!.role === 'admin';
    const clientIdFilter = isAdmin ? (req.query.clientId as string | undefined) : req.user!.clientId;

    if (!isAdmin && !clientIdFilter) {
      return res.json({ success: true, data: [] });
    }

    const filter: Record<string, unknown> = {};
    if (!isAdmin) {
      filter.clientId = clientIdFilter;
      filter.isPublished = true;
    } else if (clientIdFilter) {
      filter.clientId = clientIdFilter;
    }

    const albums = await AlbumModel.find(filter)
      .populate('clientId', 'fullName')
      .populate('bookingId', 'bookingCode')
      .sort({ createdAt: -1 })
      .lean();

    const data = await Promise.all(
      albums.map(async (a) => {
        const [photoCount, videoCount, selectedCount, rejectedCount] = await Promise.all([
          MediaFileModel.countDocuments({ albumId: a._id, mediaType: 'photo' }),
          MediaFileModel.countDocuments({ albumId: a._id, mediaType: 'video' }),
          PhotoSelectionModel.countDocuments({ albumId: a._id, status: 'selected' }),
          PhotoSelectionModel.countDocuments({ albumId: a._id, status: 'rejected' }),
        ]);
        const cl = a.clientId as { _id?: unknown; fullName?: string } | null;
        const bk = a.bookingId as { bookingCode?: string } | null;
        return {
          id: String(a._id),
          clientId: cl?._id ? String(cl._id) : '',
          clientName: cl?.fullName || '',
          bookingCode: bk?.bookingCode || null,
          title: a.title,
          description: a.description,
          hasCover: Boolean(a.coverStorageKey),
          allowDownloads: a.allowDownloads,
          allowSelection: a.allowSelection,
          selectionStatus: a.selectionStatus,
          selectionSubmittedAt: a.selectionSubmittedAt,
          isPublished: a.isPublished,
          createdAt: a.createdAt,
          photoCount,
          videoCount,
          selectedCount,
          rejectedCount,
        };
      })
    );

    res.json({ success: true, data });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const album = await AlbumModel.findById(id).populate('clientId', 'fullName').lean();
    if (!album) throw notFound('Album not found');

    const cl = album.clientId as { _id?: unknown; fullName?: string } | null;
    const albumClientId = cl?._id ? String(cl._id) : '';

    if (req.user!.role === 'client') {
      if (albumClientId !== req.user!.clientId || !album.isPublished) {
        throw forbidden('You do not have access to this album');
      }
    }

    const [mediaRows, selections] = await Promise.all([
      MediaFileModel.find({ albumId: id }).sort({ displayOrder: 1, createdAt: 1 }).lean(),
      PhotoSelectionModel.find({ albumId: id }).lean(),
    ]);

    const selMap = new Map<string, { status: string; comment: string | null }>();
    for (const s of selections) {
      selMap.set(String(s.mediaFileId), { status: s.status, comment: s.comment ?? null });
    }

    const media = mediaRows.map((m) => {
      const sel = selMap.get(String(m._id));
      return {
        id: String(m._id),
        albumId: String(m.albumId),
        mediaType: m.mediaType,
        originalFilename: m.originalFilename,
        mimeType: m.mimeType,
        fileSize: m.fileSize,
        width: m.width,
        height: m.height,
        description: m.description,
        displayOrder: m.displayOrder,
        createdAt: m.createdAt,
        selectionStatus: sel?.status || 'pending',
        selectionComment: sel?.comment || null,
      };
    });

    res.json({
      success: true,
      data: {
        album: {
          id: String(album._id),
          clientId: albumClientId,
          clientName: cl?.fullName || '',
          title: album.title,
          description: album.description,
          hasCover: Boolean(album.coverStorageKey),
          allowDownloads: album.allowDownloads,
          allowSelection: album.allowSelection,
          selectionStatus: album.selectionStatus,
          selectionSubmittedAt: album.selectionSubmittedAt,
          isPublished: album.isPublished,
          createdAt: album.createdAt,
        },
        media,
        counts: {
          totalPhotos: media.filter((m) => m.mediaType === 'photo').length,
          totalVideos: media.filter((m) => m.mediaType === 'video').length,
          selected: media.filter((m) => m.selectionStatus === 'selected').length,
          rejected: media.filter((m) => m.selectionStatus === 'rejected').length,
          pending: media.filter((m) => m.mediaType === 'photo' && m.selectionStatus === 'pending').length,
        },
      },
    });
  })
);

router.get(
  '/:id/cover',
  asyncHandler(async (req, res) => {
    const album = await AlbumModel.findById(req.params.id).lean();
    if (!album || !album.coverStorageKey) throw notFound('Album cover not found');
    if (req.user!.role === 'client' && (String(album.clientId) !== req.user!.clientId || !album.isPublished)) {
      throw forbidden('Access denied');
    }
    const stream = await getObjectStream(album.coverStorageKey);
    res.setHeader('Content-Type', album.coverMimeType || 'image/jpeg');
    stream.pipe(res);
  })
);

router.post(
  '/:id/submit-selection',
  authorize('client'),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const album = await AlbumModel.findById(id);
    if (!album || String(album.clientId) !== req.user!.clientId || !album.isPublished) {
      throw forbidden('You do not have access to this album');
    }
    if (!album.allowSelection) {
      throw badRequest('Photo selection is disabled for this album');
    }
    if (album.selectionStatus === 'submitted') {
      throw badRequest('Selections have already been submitted. Contact the studio to reopen.');
    }

    album.selectionStatus = 'submitted';
    album.selectionSubmittedAt = new Date();
    await album.save();

    const selectedCount = await PhotoSelectionModel.countDocuments({ albumId: id, status: 'selected' });

    await createNotification({
      targetRole: 'admin',
      title: 'Photo Selection Submitted',
      message: `${req.user!.fullName} submitted final selections (${selectedCount} selected) for album "${album.title}".`,
      type: 'selection',
      link: '/admin/albums',
    });

    await logAudit({
      req,
      action: 'ALBUM_SELECTION_SUBMITTED',
      entityType: 'album',
      entityId: id,
      metadata: { selectedCount },
    });

    res.json({
      success: true,
      message: 'Final photo selections submitted successfully',
      data: { selectedCount },
    });
  })
);

const createAlbumSchema = z.object({
  body: z.object({
    clientId: z.string().min(1),
    bookingId: z.string().optional().nullable(),
    eventId: z.string().optional().nullable(),
    parentAlbumId: z.string().optional().nullable(),
    title: z.string().min(2).max(200),
    description: z.string().max(1500).optional().nullable(),
    allowDownloads: z.boolean().optional().default(true),
    allowSelection: z.boolean().optional().default(true),
    isPublished: z.boolean().optional().default(false),
  }),
});

router.post(
  '/',
  authorize('admin'),
  validate(createAlbumSchema),
  asyncHandler(async (req, res) => {
    const album = await AlbumModel.create({
      ...req.body,
      bookingId: req.body.bookingId || null,
      eventId: req.body.eventId || null,
      parentAlbumId: req.body.parentAlbumId || null,
      createdBy: req.user!.id,
    });

    if (album.isPublished) {
      const client = await ClientModel.findById(album.clientId).select('userId').lean();
      if (client?.userId) {
        await createNotification({
          userId: String(client.userId),
          targetRole: 'client',
          title: 'New Album Available',
          message: `Your private gallery "${album.title}" is now ready to view.`,
          type: 'album',
          link: '/client/albums',
        });
      }
    }

    res.status(201).json({ success: true, data: album.toJSON() });
  })
);

router.patch(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await AlbumModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).lean();
    if (!updated) throw notFound('Album not found');
    res.json({ success: true, data: { ...updated, id: String(updated._id) } });
  })
);

router.post(
  '/:id/cover',
  authorize('admin'),
  imageUpload.single('cover'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest('Cover image is required');
    const album = await AlbumModel.findById(req.params.id);
    if (!album) throw notFound('Album not found');

    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const key = `clients/${album.clientId}/albums/${album._id}/album_covers/${crypto.randomUUID()}${ext}`;
    await putObject(key, req.file.buffer, req.file.mimetype);
    if (album.coverStorageKey) await deleteObject(album.coverStorageKey);

    album.coverStorageKey = key;
    album.coverMimeType = req.file.mimetype;
    await album.save();

    res.json({ success: true, message: 'Album cover updated' });
  })
);

router.post(
  '/:id/reopen-selection',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const updated = await AlbumModel.findByIdAndUpdate(
      req.params.id,
      { selectionStatus: 'reopened', selectionSubmittedAt: null },
      { new: true }
    );
    if (!updated) throw notFound('Album not found');
    await logAudit({
      req,
      action: 'ALBUM_SELECTION_REOPENED',
      entityType: 'album',
      entityId: String(req.params.id),
    });
    res.json({ success: true, data: { id: String(updated._id), selectionStatus: updated.selectionStatus } });
  })
);

router.delete(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const files = await MediaFileModel.find({ albumId: id }).lean();
    const album = await AlbumModel.findByIdAndDelete(id);
    if (!album) throw notFound('Album not found');

    await Promise.all([
      deleteObject(album.coverStorageKey),
      ...files.flatMap((f) => [deleteObject(f.storageKey), deleteObject(f.thumbnailKey)]),
    ]);
    await MediaFileModel.deleteMany({ albumId: id });
    await PhotoSelectionModel.deleteMany({ albumId: id });

    res.json({ success: true, message: 'Album deleted successfully' });
  })
);

export default router;
