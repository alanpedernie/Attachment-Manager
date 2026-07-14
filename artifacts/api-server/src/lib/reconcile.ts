/**
 * reconcile.ts
 *
 * On every server startup, fetch all users from the Supabase Auth Admin API
 * and upsert any that are missing from the local `users` table.
 *
 * This is safe and idempotent:
 *   - ON CONFLICT DO NOTHING preserves existing rows (role, name, etc.)
 *   - New rows are created with role='customer' (the safe default)
 *   - Failure is non-fatal: the server continues to start normally
 */

import { db, usersTable } from '@workspace/db';
import { logger } from './logger';

const SUPABASE_PROJECT_REF = 'ejmjrlmgbjbtcgsmdywp';

interface SupabaseAuthUser {
  id: string;
  email?: string;
  email_confirmed_at?: string | null;
}

async function fetchAllSupabaseUsers(serviceKey: string): Promise<SupabaseAuthUser[]> {
  const users: SupabaseAuthUser[] = [];
  let page = 1;
  const perPage = 1000;

  for (;;) {
    const resp = await fetch(
      `https://${SUPABASE_PROJECT_REF}.supabase.co/auth/v1/admin/users?page=${page}&per_page=${perPage}`,
      {
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
      },
    );

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      logger.warn({ status: resp.status, body: text.slice(0, 200) }, 'Supabase admin users API returned non-OK — aborting reconciliation');
      return users;
    }

    const body = (await resp.json()) as { users?: SupabaseAuthUser[] };
    const batch = body.users ?? [];
    users.push(...batch);

    if (batch.length < perPage) break;
    page++;
  }

  return users;
}

export async function reconcileUsersFromSupabase(): Promise<void> {
  const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  if (!serviceKey) {
    logger.warn('SUPABASE_SERVICE_ROLE_KEY not set — skipping startup user reconciliation');
    return;
  }

  logger.info('Starting user reconciliation from Supabase Auth…');

  const authUsers = await fetchAllSupabaseUsers(serviceKey);
  if (authUsers.length === 0) {
    logger.info('No Supabase auth users found — nothing to reconcile');
    return;
  }

  let created = 0;
  let skipped = 0;

  for (const u of authUsers) {
    if (!u.id) continue;
    const inserted = await db
      .insert(usersTable)
      .values({ id: u.id, email: u.email ?? null, role: 'customer' })
      .onConflictDoNothing({ target: usersTable.id })
      .returning({ id: usersTable.id });

    if (inserted.length > 0) {
      created++;
      logger.info({ userId: u.id, email: u.email }, 'Reconciliation: created missing users row');
    } else {
      skipped++;
    }
  }

  logger.info({ total: authUsers.length, created, skipped }, 'User reconciliation complete');
}
