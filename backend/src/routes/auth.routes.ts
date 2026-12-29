import { Router } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { UserModel, ClientModel } from '../models';
import { env } from '../config/environment';
import { authenticate } from '../middleware/authenticate';
import { authLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/helpers';
import { badRequest, unauthorized } from '../utils/errors';
import { logAudit } from '../services/auditService';

const router = Router();

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
    expectedRole: z.enum(['admin', 'client']).optional(),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(10),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password, expectedRole } = req.body;
    const user = await UserModel.findOne({ email: email.toLowerCase() });

    if (!user || !user.isActive) {
      throw unauthorized('Invalid email or password');
    }

    if (expectedRole && user.role !== expectedRole) {
      throw unauthorized('Invalid credentials for this portal');
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw unauthorized('Invalid email or password');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const client =
      user.role === 'client' ? await ClientModel.findOne({ userId: user._id }).select('_id').lean() : null;

    const signOptions: SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    };
    const token = jwt.sign(
      { sub: String(user._id), role: user.role, email: user.email },
      env.JWT_SECRET_KEY,
      signOptions
    );

    await logAudit({
      req,
      userId: String(user._id),
      userEmail: user.email,
      userRole: user.role,
      action: 'AUTH_LOGIN',
      entityType: 'user',
      entityId: String(user._id),
    });

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: String(user._id),
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          phone: user.phone,
          clientId: client ? String(client._id) : null,
        },
      },
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await UserModel.findById(req.user!.id).select('-passwordHash -resetTokenHash').lean();
    res.json({
      success: true,
      data: user
        ? {
            id: String(user._id),
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            phone: user.phone,
            lastLoginAt: user.lastLoginAt,
            clientId: req.user!.clientId ?? null,
          }
        : null,
    });
  })
);

router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await UserModel.findById(req.user!.id);
    if (!user) throw unauthorized();

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw badRequest('Current password is incorrect');

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    await logAudit({
      req,
      action: 'AUTH_CHANGE_PASSWORD',
      entityType: 'user',
      entityId: req.user!.id,
    });

    res.json({ success: true, message: 'Password updated successfully' });
  })
);

router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await UserModel.findOne({ email: email.toLowerCase(), isActive: true });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      await logAudit({
        req,
        userId: String(user._id),
        userEmail: email,
        action: 'AUTH_PASSWORD_RESET_REQUESTED',
        entityType: 'user',
        entityId: String(user._id),
      });
    }

    res.json({
      success: true,
      message:
        'If an account exists with this email, a password reset request has been logged. Clients may also contact the studio administrator directly for immediate assistance.',
    });
  })
);

router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await UserModel.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
      isActive: true,
    });
    if (!user) throw badRequest('Invalid or expired password reset token');

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    await user.save();

    await logAudit({
      req,
      userId: String(user._id),
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      entityType: 'user',
      entityId: String(user._id),
    });

    res.json({ success: true, message: 'Password has been reset successfully' });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    await logAudit({
      req,
      action: 'AUTH_LOGOUT',
      entityType: 'user',
      entityId: req.user!.id,
    });
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

export default router;
