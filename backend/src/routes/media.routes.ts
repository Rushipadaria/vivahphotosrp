import { Router } from 'express';
import crypto from 'crypto';
import path from 'path';
import archiver from 'archiver';
import { z } from 'zod';
import { AlbumModel, MediaFileModel, PhotoSelectionModel } from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { mediaUpload } from '../middleware/upload';
import { validate } from '../middleware/errorHandler';
import { asyncHandler, sanitizeFilename } from '../utils/helpers';
import { badRequest, forbidden, notFound } from '../utils/errors';
import {
  putObject,
  getObjectStream,
  deleteObject,
  processImageWithThumbnail,
} from '../services/storageService';
import { logger } from '../utils/logger';

const router = Router();
router.use(authenticate);

router.post(
  '/albums/:albumId/upload',
  authorize('admin'),
  mediaUpload.array('files', 50),
  asyncHandler(async (req, res) => {
    const albumId = String(req.params.albumId);
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) throw badRequest('At least one file is required');

    const album = await AlbumModel.findById(albumId).lean();
    if (!album) throw notFound('Album not found');

    const uploaded = [];
    for (const file of files) {
      const uid = crypto.randomUUID();
      const isVideo = file.mimetype.startsWith('video/');
      const mediaType = isVideo ? 'video' : 'photo';
      const ext = path.extname(file.originalname).toLowerCase() || (isVideo ? '.mp4' : '.jpg');
      const folder = isVideo ? 'videos' : 'photos';
      const eventSegment = album.eventId ? `events/${album.eventId}` : `albums/${album._id}`;
      const storageKey = `clients/${album.clientId}/${eventSegment}/${folder}/${uid}${ext}`;

      let thumbnailKey: string | null = null;
      let width: number | null = null;
      let height: number | null = null;

      await putObject(storageKey, file.buffer, file.mimetype);

      if (!isVideo) {
        try {
          const processed = await processImageWithThumbnail(file.buffer);
          thumbnailKey = `clients/${album.clientId}/${eventSegment}/thumbs/thumb_${uid}.webp`;
          width = processed.width ?? null;
          height = processed.height ?? null;
          await putObject(thumbnailKey, processed.thumbnail, 'image/webp');
        } catch (err) {
          logger.warn({ err, filename: file.originalname }, 'Thumbnail generation skipped');
        }
      }

      const created = await MediaFileModel.create({
        albumId: album._id,
        clientId: album.clientId,
        eventId: album.eventId ?? null,
        mediaType,
        originalFilename: file.originalname,
        storageKey,
        thumbnailKey,
        mimeType: file.mimetype,
        fileSize: file.size,
        width,
        height,
        uploadedBy: req.user!.id,
      });

      uploaded.push({
        id: String(created._id),
        albumId: String(created.albumId),
        mediaType: created.mediaType,
        originalFilename: created.originalFilename,
        mimeType: created.mimeType,
        fileSize: created.fileSize,
        width: created.width,
        height: created.height,
      });
    }

    res.status(201).json({ success: true, data: uploaded });
  })
);

async function getAuthorizedMedia(mediaId: string, user: Express.Request['user']) {
  const media = await MediaFileModel.findById(mediaId).lean();
  if (!media) throw notFound('Media file not found');
  const album = await AlbumModel.findById(media.albumId).lean();
  if (!album) throw notFound('Album not found');

  if (user!.role === 'client') {
    if (String(media.clientId) !== user!.clientId || !album.isPublished) {
      throw forbidden('You do not have access to this media file');
    }
  }
  return { media, album };
}

router.get(
  '/:id/thumbnail',
  asyncHandler(async (req, res) => {
    const { media } = await getAuthorizedMedia(String(req.params.id), req.user);
    const key = media.thumbnailKey || media.storageKey;
    const stream = await getObjectStream(key);
    res.setHeader('Content-Type', media.thumbnailKey ? 'image/webp' : media.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    stream.pipe(res);
  })
);

router.get(
  '/:id/file',
  asyncHandler(async (req, res) => {
    const { media } = await getAuthorizedMedia(String(req.params.id), req.user);
    const stream = await getObjectStream(media.storageKey);
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    stream.pipe(res);
  })
);

router.get(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const { media, album } = await getAuthorizedMedia(String(req.params.id), req.user);
    if (req.user!.role === 'client' && !album.allowDownloads) {
      throw forbidden('Downloads are currently disabled for this album');
    }
    const stream = await getObjectStream(media.storageKey);
    const filename = sanitizeFilename(media.originalFilename);
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    stream.pipe(res);
  })
);

const selectionSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'selected', 'rejected']),
    comment: z.string().max(500).optional().nullable(),
  }),
});

router.put(
  '/:id/selection',
  validate(selectionSchema),
  asyncHandler(async (req, res) => {
    const { media, album } = await getAuthorizedMedia(String(req.params.id), req.user);
    if (media.mediaType !== 'photo') {
      throw badRequest('Only photographs can be selected or rejected');
    }
    if (req.user!.role === 'client') {
      if (!album.allowSelection) throw badRequest('Photo selection is disabled for this album');
      if (album.selectionStatus === 'submitted') {
        throw forbidden('Final selections are locked. Contact the studio to reopen.');
      }
    }

    const { status, comment } = req.body;
    await PhotoSelectionModel.findOneAndUpdate(
      { mediaFileId: media._id, clientId: media.clientId },
      {
        albumId: media.albumId,
        mediaFileId: media._id,
        clientId: media.clientId,
        status,
        ...(comment !== undefined ? { comment } : {}),
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: { mediaFileId: String(media._id), status } });
  })
);

router.get(
  '/albums/:albumId/zip',
  asyncHandler(async (req, res) => {
    const albumId = String(req.params.albumId);
    const mode = req.query.mode === 'selected' ? 'selected' : 'all';

    const album = await AlbumModel.findById(albumId).lean();
    if (!album) throw notFound('Album not found');

    if (req.user!.role === 'client') {
      if (String(album.clientId) !== req.user!.clientId || !album.isPublished) {
        throw forbidden('Access denied to this album');
      }
      if (!album.allowDownloads) {
        throw forbidden('Downloads are currently disabled for this album');
      }
    }

    let files = [];
    if (mode === 'selected') {
      const selected = await PhotoSelectionModel.find({ albumId, status: 'selected' })
        .select('mediaFileId')
        .lean();
      const ids = selected.map((s) => s.mediaFileId);
      files = await MediaFileModel.find({ _id: { $in: ids }, mediaType: 'photo' })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean();
    } else {
      files = await MediaFileModel.find({ albumId, mediaType: 'photo' })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean();
    }

    if (!files.length) {
      throw badRequest(
        mode === 'selected'
          ? 'No selected photographs found to download'
          : 'No photographs found in this album'
      );
    }

    const safeTitle = sanitizeFilename(album.title) || 'album';
    const zipName = `${safeTitle}_${mode === 'selected' ? 'selected_photos' : 'all_photos'}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.on('error', (err) => {
      logger.error({ err, albumId }, 'ZIP archive generation error');
      if (!res.headersSent) res.status(500).end();
    });

    archive.pipe(res);

    const usedNames = new Map<string, number>();
    for (const file of files) {
      try {
        const stream = await getObjectStream(file.storageKey);
        const rawName = sanitizeFilename(file.originalFilename);
        let entryName = rawName;
        const count = usedNames.get(rawName) ?? 0;
        if (count > 0) {
          const ext = path.extname(rawName);
          const base = rawName.slice(0, rawName.length - ext.length);
          entryName = `${base}_${count}${ext}`;
        }
        usedNames.set(rawName, count + 1);
        archive.append(stream, { name: entryName });
      } catch (err) {
        logger.warn({ err, mediaId: file._id }, 'Skipping missing file during ZIP stream');
      }
    }

    await archive.finalize();
  })
);

router.delete(
  '/:id',
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await MediaFileModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw notFound('Media file not found');
    await Promise.all([deleteObject(deleted.storageKey), deleteObject(deleted.thumbnailKey)]);
    await PhotoSelectionModel.deleteMany({ mediaFileId: req.params.id });
    res.json({ success: true, message: 'Media file deleted' });
  })
);

export default router;
