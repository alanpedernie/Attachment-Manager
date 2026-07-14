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

/**
 * Global auth middleware.
 *
 * Runs on every request. Always attaches `req.isAuthenticated()`.
 * If a valid Supabase JWT is present in the Authorization header:
 *   - Verifies it via JWKS (cached for process lifetime)
 *   - Upserts the user row in the local `users` table (with retry for transient DB errors)
 *   - Sets `req.user`
 *
 * Routes that require auth should call `req.isAuthenticated()` and return 401 if false.
 */
export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  // Always install isAuthenticated so routes can call it unconditionally.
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
    // Token is invalid or expired — treat as unauthenticated, but don't block
    console.warn('[auth] JWT rejected:', (err as Error).message);
    next();
    return;
  }

  if (!payload.sub) {
    next();
    return;
  }

  // Upsert the user row, retrying up to 3 times for transient DB errors
  // (e.g. connection pool exhaustion or replication lag on first-request race).
  const MAX_ATTEMPTS = 3;
  let lastErr: Error | undefined;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      req.user = await getOrCreateUser(payload.sub, payload.email);
      lastErr = undefined;
      break;
    } catch (err) {
      lastErr = err as Error;
      if (attempt < MAX_ATTEMPTS) {
        await new Promise<void>((resolve) => setTimeout(resolve, 80 * attempt));
      }
    }
  }

  if (lastErr) {
    console.error(
      `[auth] getOrCreateUser failed after ${MAX_ATTEMPTS} attempts for sub=${payload.sub}:`,
      lastErr.message,
    );
    // Do NOT call next() without req.user — the request proceeds as unauthenticated.
    // Routes that require auth will return 401; public routes will still work.
  }

  next();
}
