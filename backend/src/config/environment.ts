import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET_KEY: z.string().min(16, 'JWT_SECRET_KEY must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  STORAGE_BACKEND: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.coerce.number().int().positive().default(26214400), // 25 MB
  MAX_VIDEO_SIZE: z.coerce.number().int().positive().default(524288000), // 500 MB
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => {
      const normalized = v?.trim().toLowerCase();
      return normalized === 'true' || normalized === '1';
    }),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((i) => `${i.path.join('.')}: ${i.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = parsed.data;

export const OFFICIAL_BUSINESS = {
  name: 'Vivah Photos Bharuch',
  tagline: 'Capturing Your Beautiful Moments',
  phone: '9898714618',
  whatsappNumber: '919898714618',
  email: 'vivahphotosrp@gmail.com',
  instagram: 'https://www.instagram.com/vivah_photos_bharuch/',
  youtube: 'https://www.youtube.com/@vivahphotosrp',
  googleMaps: 'https://maps.app.goo.gl/XqFMnRJ92HLWizyt7',
  address:
    '105, Bhrugu Manzil Shopping, Railway Station Rd, opp. S T Depot, Old Town, Bharuch, Gujarat 392001',
  locations: ['India', 'Canada', 'United Kingdom'],
} as const;
