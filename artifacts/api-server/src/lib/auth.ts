import jwt from 'jsonwebtoken';
import type { AuthUser } from '@workspace/api-zod';
import { db, usersTable } from '@workspace/db';
import { eq } from 'drizzle-orm';

export interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  aud?: string;
  role?: string;
  iat?: number;
  exp?: number;
}

export function verifySupabaseToken(token: string): SupabaseJwtPayload {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) throw new Error('SUPABASE_JWT_SECRET is not configured');
  return jwt.verify(token, secret) as SupabaseJwtPayload;
}

export async function getOrCreateUser(
  sub: string,
  email?: string,
): Promise<AuthUser> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, sub));

  if (existing) {
    return {
      id: existing.id,
      email: existing.email ?? email ?? null,
      firstName: existing.firstName,
      lastName: existing.lastName,
      profileImageUrl: existing.profileImageUrl,
      role: existing.role,
    };
  }

  const [created] = await db
    .insert(usersTable)
    .values({
      id: sub,
      email: email ?? null,
      role: 'customer',
    })
    .returning();

  return {
    id: created.id,
    email: created.email ?? email ?? null,
    firstName: created.firstName,
    lastName: created.lastName,
    profileImageUrl: created.profileImageUrl,
    role: created.role,
  };
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}
