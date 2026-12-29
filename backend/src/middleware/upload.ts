import multer from 'multer';
import { env } from '../config/environment';
import { badRequest } from '../utils/errors';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/quicktime', 'video/webm']);
const ALLOWED_ALL_MIME = new Set([...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME]);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_FILE_SIZE,
    files: 50,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype.toLowerCase())) {
      return cb(badRequest('Only JPG, JPEG, PNG, and WebP images are allowed'));
    }
    cb(null, true);
  },
});

export const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_VIDEO_SIZE,
    files: 50,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_ALL_MIME.has(file.mimetype.toLowerCase())) {
      return cb(badRequest('Only JPG, JPEG, PNG, WebP images and MP4/WebM/MOV videos are allowed'));
    }
    cb(null, true);
  },
});
