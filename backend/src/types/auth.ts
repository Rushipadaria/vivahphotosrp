export type UserRole = 'admin' | 'client';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  clientId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
