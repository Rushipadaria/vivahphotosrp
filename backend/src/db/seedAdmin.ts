import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { UserModel } from '../models';
import { logger } from '../utils/logger';

async function seedAdmin() {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  const fullName = process.env.ADMIN_SEED_NAME?.trim() || 'Vivah Photos Bharuch Admin';

  if (!email || !password || password.length < 8) {
    throw new Error(
      'ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD (min 8 chars) must be set in environment variables'
    );
  }

  await connectDatabase();
  try {
    const existing = await UserModel.findOne({ email });
    if (existing) {
      logger.info({ email }, 'Admin account already exists (not overwritten)');
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await UserModel.create({
      email,
      passwordHash,
      fullName,
      role: 'admin',
      phone: '9898714618',
      isActive: true,
    });
    logger.info({ email }, 'Admin account created in MongoDB');
  } finally {
    await disconnectDatabase();
  }
}

seedAdmin().catch((err) => {
  logger.error({ err }, 'Admin seed failed');
  process.exit(1);
});
