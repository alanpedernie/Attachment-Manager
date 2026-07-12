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

  let payload;
  try {
    payload = await verifySupabaseToken(token);
  } catch (err) {
    // Token is invalid or expired — treat as unauthenticated
    console.warn('[auth] JWT rejected:', (err as Error).message);
    next();
    return;
  }

  if (!payload.sub) {
    next();
    return;
  }

  try {
    req.user = await getOrCreateUser(payload.sub, payload.email);
  } catch (err) {
    // DB error during user upsert — log but don't block the request entirely
    console.error('[auth] getOrCreateUser failed:', (err as Error).message);
  }

  next();
}
