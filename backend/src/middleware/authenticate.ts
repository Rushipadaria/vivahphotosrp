import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/environment';
import { UserModel, ClientModel } from '../models';
import { unauthorized, forbidden } from '../utils/errors';
import { UserRole } from '../types/auth';

interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(unauthorized('Missing or invalid authorization token'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(unauthorized('Missing authorization token'));
    }

    const decoded = jwt.verify(token, env.JWT_SECRET_KEY) as JwtPayload;
    const user = await UserModel.findById(decoded.sub).lean();

    if (!user || !user.isActive) {
      return next(unauthorized('Account is inactive or no longer exists'));
    }

    const client =
      user.role === 'client' ? await ClientModel.findOne({ userId: user._id }).select('_id').lean() : null;

    req.user = {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      role: user.role as UserRole,
      clientId: client ? String(client._id) : null,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(unauthorized('Token has expired'));
    }
    return next(unauthorized('Invalid authentication token'));
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(forbidden('Insufficient permissions'));
    }
    next();
  };
}
