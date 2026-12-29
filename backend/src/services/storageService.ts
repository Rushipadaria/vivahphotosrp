import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import sharp from 'sharp';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { env } from '../config/environment';
import { logger } from '../utils/logger';

const uploadRoot = path.resolve(process.cwd(), env.UPLOAD_DIR);

const s3Client =
  env.STORAGE_BACKEND === 's3' && env.S3_BUCKET && env.S3_REGION
    ? new S3Client({
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT || undefined,
        forcePathStyle: env.S3_FORCE_PATH_STYLE,
        credentials:
          env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
            ? {
                accessKeyId: env.S3_ACCESS_KEY_ID,
                secretAccessKey: env.S3_SECRET_ACCESS_KEY,
              }
            : undefined,
      })
    : null;

function resolveSafeLocalPath(storageKey: string): string {
  const normalized = storageKey.replace(/^[/\\]+/, '').replace(/\.\./g, '');
  const fullPath = path.resolve(uploadRoot, normalized);
  if (!fullPath.startsWith(uploadRoot)) {
    throw new Error('Invalid storage path');
  }
  return fullPath;
}

export function ensureUploadDirs(): void {
  const dirs = ['clients', 'portfolio', 'website', 'tmp'];
  for (const d of dirs) {
    fs.mkdirSync(path.join(uploadRoot, d), { recursive: true });
  }
}

export async function putObject(
  storageKey: string,
  buffer: Buffer,
  contentType: string
): Promise<void> {
  if (s3Client && env.S3_BUCKET) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: storageKey,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return;
  }

  const fullPath = resolveSafeLocalPath(storageKey);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  await fs.promises.writeFile(fullPath, buffer);
}

export async function getObjectStream(storageKey: string): Promise<Readable> {
  if (s3Client && env.S3_BUCKET) {
    const res = await s3Client.send(
      new GetObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: storageKey,
      })
    );
    if (!res.Body) throw new Error('Empty S3 object body');
    return res.Body as Readable;
  }

  const fullPath = resolveSafeLocalPath(storageKey);
  if (!fs.existsSync(fullPath)) {
    throw new Error('File not found in storage');
  }
  return fs.createReadStream(fullPath);
}

export async function deleteObject(storageKey: string | null | undefined): Promise<void> {
  if (!storageKey) return;
  try {
    if (s3Client && env.S3_BUCKET) {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: env.S3_BUCKET,
          Key: storageKey,
        })
      );
      return;
    }
    const fullPath = resolveSafeLocalPath(storageKey);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  } catch (err) {
    logger.warn({ err, storageKey }, 'Failed to delete storage object');
  }
}

export async function processImageWithThumbnail(
  buffer: Buffer
): Promise<{ thumbnail: Buffer; width?: number; height?: number }> {
  const image = sharp(buffer).rotate();
  const metadata = await image.metadata();
  const thumbnail = await image
    .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  return {
    thumbnail,
    width: metadata.width,
    height: metadata.height,
  };
}
