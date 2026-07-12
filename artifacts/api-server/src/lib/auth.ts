import jwt from 'jsonwebtoken';
import { createPublicKey, type KeyObject } from 'crypto';
import type { AuthUser } from '@workspace/api-zod';
import { db, usersTable } from '@workspace/db';
import { eq } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Supabase JWKS — EC public key for ES256 JWT verification
// ---------------------------------------------------------------------------
// Supabase now signs JWTs with ES256 (ECDSA/P-256), not HS256. We fetch the
// public key from the project's JWKS endpoint and cache it for the process
// lifetime. The key is public and rotates extremely rarely; if it ever does,
// a server restart will pick up the new key.

const SUPABASE_PROJECT_REF = 'ejmjrlmgbjbtcgsmdywp';
const JWKS_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co/auth/v1/.well-known/jwks.json`;

let _publicKeyPromise: Promise<KeyObject> | null = null;

function getPublicKey(): Promise<KeyObject> {
  if (!_publicKeyPromise) {
    _publicKeyPromise = (async () => {
      const res = await fetch(JWKS_URL);
      if (!res.ok) throw new Error(`Failed to fetch JWKS (${res.status})`);
      const { keys } = (await res.json()) as {
        keys: Array<Record<string, unknown>>;
      };
      const ecKey = keys.find((k) => k['alg'] === 'ES256' || k['kty'] === 'EC');
      if (!ecKey) throw new Error('No ES256/EC key found in Supabase JWKS');
      return createPublicKey({ key: ecKey, format: 'jwk' });
    })().catch((err) => {
      // Reset so the next request retries the fetch
      _publicKeyPromise = null;
      throw err;
    });
  }
  return _publicKeyPromise;
}

// Warm the cache immediately when this module loads so the first request
// doesn't block on a network round-trip.
getPublicKey().catch(() => {
  /* logged in verifySupabaseToken — ignore here */
});

// ---------------------------------------------------------------------------
// JWT verification
// ---------------------------------------------------------------------------
export interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  aud?: string;
  role?: string;
  iat?: number;
  exp?: number;
}

export async function verifySupabaseToken(
  token: string,
): Promise<SupabaseJwtPayload> {
  const publicKey = await getPublicKey();
  return jwt.verify(token, publicKey, {
    algorithms: ['ES256'],
  }) as SupabaseJwtPayload;
}

// ---------------------------------------------------------------------------
// User upsert
// ---------------------------------------------------------------------------
export async function getOrCreateUser(
  sub: string,
  email?: string,
): Promise<AuthUser> {
  // Upsert: insert the user if they don't exist, skip if they do (race-safe).
  // ON CONFLICT DO NOTHING means concurrent first-logins won't throw.
  await db
    .insert(usersTable)
    .values({ id: sub, email: email ?? null, role: 'customer' })
    .onConflictDoNothing({ target: usersTable.id });

  // Always fetch after upsert so we get the definitive row (with current role).
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, sub));

  if (!user) throw new Error(`User row missing after upsert for sub=${sub}`);

  return {
    id: user.id,
    email: user.email ?? email ?? null,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl,
    role: user.role,
  };
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}
