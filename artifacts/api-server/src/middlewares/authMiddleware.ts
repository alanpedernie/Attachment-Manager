import type { AuthUser } from '@workspace/api-zod';
import { type NextFunction, type Request, type Response } from 'express';
import { verifySupabaseToken, getOrCreateUser, extractBearerToken } from '../lib/auth';

declare global {
  namespace Express {
    interface User extends AuthUser {}

    interface Request {
      isAuthenticated(): this is AuthedRequest;
      user?: User | undefined;
    }

    export interface AuthedRequest {
      user: User;
    }
  }
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  req.isAuthenticated = function (this: Request) {
    return this.user != null;
  } as Request['isAuthenticated'];

  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = await verifySupabaseToken(token);
    if (!payload.sub) {
      next();
      return;
    }
    req.user = await getOrCreateUser(payload.sub, payload.email);
  } catch (err) {
    // Invalid or expired token — treat as unauthenticated
    console.error('[auth] JWT verification failed:', (err as Error).message);
  }

  next();
}
