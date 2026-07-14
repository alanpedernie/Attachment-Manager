import { Router, type IRouter, type Request, type Response } from 'express';
import { db, usersTable } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { GetCurrentAuthUserResponse } from '@workspace/api-zod';

const router: IRouter = Router();

// ---------------------------------------------------------------------------
// POST /auth/register — server-side user creation via Supabase Admin API.
//
// Why here instead of the client calling supabase.auth.signUp() directly?
// Supabase's built-in email provider hard-limits to 4 confirmation emails/hour.
// By creating the user server-side with `email_confirm: true` we skip that
// email entirely — no rate limit, no SMTP dependency, immediate login.
// ---------------------------------------------------------------------------
const SUPABASE_PROJECT_REF = 'ejmjrlmgbjbtcgsmdywp';
const SUPABASE_ADMIN_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co/auth/v1/admin/users`;

router.post('/auth/register', async (req: Request, res: Response): Promise<void> => {
  const { email, password, agentCode } = req.body as { email?: string; password?: string; agentCode?: string };

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'Valid email is required.' });
    return;
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const serviceRoleKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  if (!serviceRoleKey) {
    res.status(500).json({ error: 'Server misconfiguration: missing service role key.' });
    return;
  }

  const adminRes = await fetch(SUPABASE_ADMIN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${serviceRoleKey}`,
      'apikey': serviceRoleKey,
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,   // skip confirmation email — user can log in immediately
    }),
  });

  const body = await adminRes.json() as Record<string, unknown>;

  if (!adminRes.ok) {
    // Surface a clean error without leaking internal details
    const msg = typeof body['msg'] === 'string' ? body['msg']
              : typeof body['message'] === 'string' ? body['message']
              : typeof body['error_description'] === 'string' ? body['error_description']
              : 'Registration failed.';

    // Supabase returns 422 when the email is already registered
    const status = adminRes.status === 422 ? 409 : adminRes.status;
    res.status(status).json({ error: msg });
    return;
  }

  // Upsert local users row now (don't wait for first login)
  const newUserId = typeof body['id'] === 'string' ? body['id'] : null;
  if (newUserId) {
    try {
      const { db, usersTable, agentProfilesTable, agentReferralsTable, agentCustomerLinksTable } = await import('@workspace/db');
      const { eq } = await import('drizzle-orm');
      await db.insert(usersTable)
        .values({ id: newUserId, email: (email as string).trim().toLowerCase(), role: 'customer' })
        .onConflictDoNothing({ target: usersTable.id });

      // If an agent referral code was provided, record the referral and link
      if (agentCode && typeof agentCode === 'string') {
        const [agentProfile] = await db
          .select({ id: agentProfilesTable.id })
          .from(agentProfilesTable)
          .where(eq(agentProfilesTable.referralCode, agentCode.trim().toUpperCase()));
        if (agentProfile) {
          await db.insert(agentReferralsTable)
            .values({ agentProfileId: agentProfile.id, referredUserId: newUserId, referralCode: agentCode.trim().toUpperCase() })
            .onConflictDoNothing({ target: agentReferralsTable.referredUserId });
          await db.insert(agentCustomerLinksTable)
            .values({ agentProfileId: agentProfile.id, customerId: newUserId, linkedBy: newUserId })
            .onConflictDoNothing({ target: agentCustomerLinksTable.customerId });
        }
      }
    } catch (linkErr) {
      // Non-fatal: don't block registration if agent link fails
      console.warn('[register] agent link error:', (linkErr as Error).message);
    }
  }

  res.status(201).json({ success: true });
});

// GET /auth/user — return current user (with role) from our DB
router.get('/auth/user', (req: Request, res: Response) => {
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

// PATCH /auth/profile — let authenticated users update their display name
router.patch('/auth/profile', async (req: Request, res: Response): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { firstName, lastName } = req.body as { firstName?: string; lastName?: string };

  const [updated] = await db
    .update(usersTable)
    .set({
      ...(firstName !== undefined ? { firstName } : {}),
      ...(lastName !== undefined ? { lastName } : {}),
    })
    .where(eq(usersTable.id, req.user.id))
    .returning();

  res.json({
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    profileImageUrl: updated.profileImageUrl,
    role: updated.role,
  });
});

export default router;
