/**
 * Agent-facing routes (mounted at /agent)
 * Accessible by users with role: agent | senior_agent | agent_pending
 */
import { Router, type IRouter, type Request, type Response } from 'express';
import { eq, and, desc, sql, inArray, or, isNotNull } from 'drizzle-orm';
import { db } from '@workspace/db';
import {
  usersTable,
  agentApplicationsTable,
  agentProfilesTable,
  agentAgreementsTable,
  agentCustomerLinksTable,
  agentReferralsTable,
  agentCommissionPlansTable,
  agentCommissionRecordsTable,
  agentPayoutMethodsTable,
  agentPayoutsTable,
  ordersTable,
  orderImagesTable,
} from '@workspace/db';
import { insertAgentApplicationSchema } from '@workspace/db';
import { sendMail } from '../lib/mailer.js';
import { logger } from '../lib/logger.js';

const router: IRouter = Router();

const AGENT_ROLES = new Set(['agent', 'senior_agent', 'staff', 'admin']);
const PENDING_OR_AGENT = new Set(['agent_pending', 'agent', 'senior_agent', 'staff', 'admin']);

function requireAuth(req: Request, res: Response): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({
      error: 'Unauthorized',
      message:
        'Fadhigaaga wuu dhacay. Fadlan mar kale gal.\n' +
        'Your session has expired. Please sign in again.',
    });
    return false;
  }
  return true;
}

function requireAgent(req: Request, res: Response): boolean {
  if (!requireAuth(req, res)) return false;
  if (!AGENT_ROLES.has(req.user!.role)) {
    res.status(403).json({ error: 'Agent access required' });
    return false;
  }
  return true;
}

// ── GET /agent/profile ────────────────────────────────────────────────────
router.get('/agent/profile', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db
    .select()
    .from(agentProfilesTable)
    .where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const [plan] = await db
    .select()
    .from(agentCommissionPlansTable)
    .where(and(eq(agentCommissionPlansTable.agentProfileId, profile.id), eq(agentCommissionPlansTable.active, true)))
    .limit(1);

  const [agreement] = await db
    .select()
    .from(agentAgreementsTable)
    .where(eq(agentAgreementsTable.agentProfileId, profile.id))
    .orderBy(desc(agentAgreementsTable.createdAt))
    .limit(1);

  res.json({ profile, plan: plan ?? null, agreement: agreement ?? null });
});

// ── GET /agent/dashboard ──────────────────────────────────────────────────
router.get('/agent/dashboard', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;

  const [profile] = await db
    .select()
    .from(agentProfilesTable)
    .where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const [stats] = await db
    .select({
      totalCustomers: sql<number>`COUNT(DISTINCT agent_customer_links.customer_id)::int`,
      totalOrders: sql<number>`COUNT(DISTINCT orders.id)::int`,
      estimatedCommission: sql<string>`COALESCE(SUM(CASE WHEN agent_commission_records.status = 'estimated' THEN agent_commission_records.amount ELSE 0 END), 0)::text`,
      earnedCommission: sql<string>`COALESCE(SUM(CASE WHEN agent_commission_records.status IN ('earned','approved_for_payout') THEN agent_commission_records.amount ELSE 0 END), 0)::text`,
      availableForPayout: sql<string>`COALESCE(SUM(CASE WHEN agent_commission_records.status = 'approved_for_payout' THEN agent_commission_records.amount ELSE 0 END), 0)::text`,
      totalPaid: sql<string>`COALESCE(SUM(CASE WHEN agent_commission_records.status = 'paid' THEN agent_commission_records.amount ELSE 0 END), 0)::text`,
    })
    .from(agentProfilesTable)
    .leftJoin(agentCustomerLinksTable, eq(agentCustomerLinksTable.agentProfileId, agentProfilesTable.id))
    .leftJoin(ordersTable, sql`orders.customer_id = agent_customer_links.customer_id`)
    .leftJoin(agentCommissionRecordsTable, and(
      eq(agentCommissionRecordsTable.agentProfileId, agentProfilesTable.id),
    ))
    .where(eq(agentProfilesTable.id, profile.id))
    .groupBy(agentProfilesTable.id);

  // Include recent orders via customer-link OR directly assigned by admin
  const recentOrders = await db
    .select({
      id: ordersTable.id,
      platform: ordersTable.platform,
      status: ordersTable.status,
      productName: ordersTable.productName,
      quantity: ordersTable.quantity,
      createdAt: ordersTable.createdAt,
      customerEmail: usersTable.email,
    })
    .from(ordersTable)
    .leftJoin(agentCustomerLinksTable, and(
      sql`orders.customer_id = agent_customer_links.customer_id`,
      eq(agentCustomerLinksTable.agentProfileId, profile.id),
    ))
    .leftJoin(usersTable, eq(usersTable.id, ordersTable.customerId))
    .where(or(
      isNotNull(agentCustomerLinksTable.agentProfileId),
      eq(ordersTable.assistedByAgentId, profile.id),
    ))
    .orderBy(desc(ordersTable.createdAt))
    .limit(5);

  const [agreementInfo] = await db
    .select({ status: agentAgreementsTable.status, endDate: agentAgreementsTable.endDate })
    .from(agentAgreementsTable)
    .where(eq(agentAgreementsTable.agentProfileId, profile.id))
    .orderBy(desc(agentAgreementsTable.createdAt))
    .limit(1);

  const [plan] = await db
    .select({ model: agentCommissionPlansTable.model, payoutSchedule: agentCommissionPlansTable.payoutSchedule })
    .from(agentCommissionPlansTable)
    .where(and(eq(agentCommissionPlansTable.agentProfileId, profile.id), eq(agentCommissionPlansTable.active, true)))
    .limit(1);

  res.json({
    profile,
    stats: stats ?? { totalCustomers: 0, totalOrders: 0, estimatedCommission: '0', earnedCommission: '0', availableForPayout: '0', totalPaid: '0' },
    recentOrders,
    agreementStatus: agreementInfo?.status ?? null,
    commissionPlanSummary: plan ?? null,
  });
});

// ── GET /agents — Public agent directory (no auth required) ──────────────
router.get('/agents', async (req, res): Promise<void> => {
  const agents = await db
    .select({
      id: agentProfilesTable.id,
      agentId: agentProfilesTable.agentId,
      fullName: agentProfilesTable.fullName,
      city: agentProfilesTable.city,
      status: agentProfilesTable.status,
      rating: agentProfilesTable.rating,
      badge: agentProfilesTable.badge,
      ordersCompleted: agentProfilesTable.ordersCompleted,
      customersHelped: agentProfilesTable.customersHelped,
      approvedAt: agentProfilesTable.approvedAt,
      agentLocationType: agentProfilesTable.agentLocationType,
      countryCode: agentProfilesTable.countryCode,
      countryName: agentProfilesTable.countryName,
      serviceAreas: agentProfilesTable.serviceAreas,
      liveOrdersCompleted: sql<number>`(
        SELECT COUNT(*) FROM orders
        WHERE assisted_by_agent_id = agent_profiles.id
        AND status IN ('delivered', 'completed', 'payment_confirmed', 'processing', 'shipped')
      )::int`,
    })
    .from(agentProfilesTable)
    .where(eq(agentProfilesTable.status, 'active'))
    .orderBy(desc(agentProfilesTable.approvedAt));

  res.json({ agents });
});

// ── POST /agent/apply ─────────────────────────────────────────────────────
// Any logged-in customer can apply; sets role to agent_pending
router.post('/agent/apply', async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const userId = req.user!.id;

  // Block if already agent_pending or above
  if (PENDING_OR_AGENT.has(req.user!.role)) {
    res.status(409).json({ error: 'Already an agent or application pending.' });
    return;
  }

  // One active application per user
  const [existing] = await db
    .select({ id: agentApplicationsTable.id, status: agentApplicationsTable.status })
    .from(agentApplicationsTable)
    .where(and(eq(agentApplicationsTable.userId, userId), inArray(agentApplicationsTable.status, ['pending', 'more_info_required'])));
  if (existing) {
    res.status(409).json({ error: 'You already have a pending application.' });
    return;
  }

  const parsed = insertAgentApplicationSchema.safeParse({ ...req.body, userId });
  if (!parsed.success) {
    const fieldErrors = parsed.error.issues
      .map(i => `${i.path.join('.')||'field'}: ${i.message}`)
      .join('; ');
    console.error('[agent/apply] Validation failed for user', userId, ':', parsed.error.issues);
    res.status(400).json({ error: `Validation failed — ${fieldErrors}` });
    return;
  }

  const [app] = await db.insert(agentApplicationsTable).values(parsed.data).returning();

  // Promote to agent_pending
  await db.update(usersTable).set({ role: 'agent_pending' }).where(eq(usersTable.id, userId));

  // Notify admin — fire-and-forget, never blocks the response
  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    const applicantName = parsed.data.fullName || 'Unknown';
    const agentType = parsed.data.agentLocationType ?? 'N/A';
    const country = parsed.data.countryName ?? 'N/A';
    const city = parsed.data.city || 'N/A';
    const dashboardUrl = `${process.env.APP_ORIGIN ?? 'https://dalboiyofaido.com'}/admin/applications`;

    sendMail({
      to: adminEmail,
      subject: `New agent application from ${applicantName}`,
      html: `
        <h2>New Agent Application</h2>
        <table cellpadding="6" cellspacing="0">
          <tr><td><strong>Name</strong></td><td>${applicantName}</td></tr>
          <tr><td><strong>Agent type</strong></td><td>${agentType}</td></tr>
          <tr><td><strong>Country</strong></td><td>${country}</td></tr>
          <tr><td><strong>City</strong></td><td>${city}</td></tr>
        </table>
        <p><a href="${dashboardUrl}">Review applications in the admin dashboard →</a></p>
      `.trim(),
    }).catch((err: unknown) => {
      logger.error({ err }, '[agent/apply] Failed to send admin notification email');
    });
  }

  res.status(201).json({ application: app });
});

// ── GET /agent/application ────────────────────────────────────────────────
router.get('/agent/application', async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const [app] = await db
    .select()
    .from(agentApplicationsTable)
    .where(eq(agentApplicationsTable.userId, req.user!.id))
    .orderBy(desc(agentApplicationsTable.createdAt))
    .limit(1);
  res.json({ application: app ?? null });
});

// ── GET /agent/customers ──────────────────────────────────────────────────
router.get('/agent/customers', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const customers = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      linkedAt: agentCustomerLinksTable.linkedAt,
      orderCount: sql<number>`(SELECT COUNT(*) FROM orders WHERE customer_id = users.id)::int`,
    })
    .from(agentCustomerLinksTable)
    .innerJoin(usersTable, eq(usersTable.id, agentCustomerLinksTable.customerId))
    .where(eq(agentCustomerLinksTable.agentProfileId, profile.id))
    .orderBy(desc(agentCustomerLinksTable.linkedAt));

  res.json({ customers });
});

// ── GET /agent/customers/:id/orders ──────────────────────────────────────
router.get('/agent/customers/:id/orders', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const customerId = req.params.id;

  // Verify this customer is actually linked to the agent
  const [link] = await db
    .select()
    .from(agentCustomerLinksTable)
    .where(and(
      eq(agentCustomerLinksTable.agentProfileId, profile.id),
      eq(agentCustomerLinksTable.customerId, customerId),
    ));

  if (!link) { res.status(403).json({ error: 'Customer not linked to this agent' }); return; }

  const orders = await db
    .select({
      id: ordersTable.id,
      platform: ordersTable.platform,
      status: ordersTable.status,
      productName: ordersTable.productName,
      quantity: ordersTable.quantity,
      createdAt: ordersTable.createdAt,
    })
    .from(ordersTable)
    .where(eq(ordersTable.customerId, customerId))
    .orderBy(desc(ordersTable.createdAt));

  res.json({ orders });
});

// ── GET /agent/orders ─────────────────────────────────────────────────────
router.get('/agent/orders', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  // Include orders either via customer-link OR directly assigned by admin
  const orders = await db
    .select({
      id: ordersTable.id,
      platform: ordersTable.platform,
      status: ordersTable.status,
      productName: ordersTable.productName,
      quantity: ordersTable.quantity,
      isAssisted: ordersTable.isAssisted,
      createdAt: ordersTable.createdAt,
      customerEmail: usersTable.email,
      commissionStatus: agentCommissionRecordsTable.status,
      commissionAmount: agentCommissionRecordsTable.amount,
    })
    .from(ordersTable)
    .leftJoin(agentCustomerLinksTable, and(
      sql`orders.customer_id = agent_customer_links.customer_id`,
      eq(agentCustomerLinksTable.agentProfileId, profile.id),
    ))
    .leftJoin(usersTable, eq(usersTable.id, ordersTable.customerId))
    .leftJoin(agentCommissionRecordsTable, and(
      eq(agentCommissionRecordsTable.orderId, ordersTable.id),
      eq(agentCommissionRecordsTable.agentProfileId, profile.id),
    ))
    .where(or(
      isNotNull(agentCustomerLinksTable.agentProfileId),
      eq(ordersTable.assistedByAgentId, profile.id),
    ))
    .orderBy(desc(ordersTable.createdAt));

  res.json({ orders });
});

// ── POST /agent/orders/assisted ───────────────────────────────────────────
// Agent creates an order on behalf of a linked customer
router.post('/agent/orders/assisted', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }
  if (profile.status !== 'active') { res.status(403).json({ error: 'Agent account is not active' }); return; }

  const { customerId, platform, productName, quantity, color, size, model: productModel, customerNotes, sourcingMarket, agentSuggestedPrice } = req.body as Record<string, unknown>;

  if (!customerId || !platform) {
    res.status(400).json({ error: 'customerId and platform are required' });
    return;
  }

  // Ensure the customer is linked to this agent
  const [link] = await db
    .select()
    .from(agentCustomerLinksTable)
    .where(and(eq(agentCustomerLinksTable.agentProfileId, profile.id), eq(agentCustomerLinksTable.customerId, String(customerId))));
  if (!link) {
    res.status(403).json({ error: 'This customer is not linked to your agent account' });
    return;
  }

  const [order] = await db
    .insert(ordersTable)
    .values({
      customerId: String(customerId),
      platform: String(platform),
      productName: productName ? String(productName) : null,
      quantity: Number(quantity) || 1,
      color: color ? String(color) : null,
      size: size ? String(size) : null,
      model: productModel ? String(productModel) : null,
      customerNotes: customerNotes ? String(customerNotes) : null,
      isAssisted: true,
      assistedByAgentId: profile.id,
      sourcingMarket: sourcingMarket ? String(sourcingMarket) : null,
      agentSuggestedPrice: agentSuggestedPrice ? String(agentSuggestedPrice) : null,
    })
    .returning();

  res.status(201).json({ order });
});

// ── GET /agent/earnings ───────────────────────────────────────────────────
router.get('/agent/earnings', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const records = await db
    .select({
      id: agentCommissionRecordsTable.id,
      orderId: agentCommissionRecordsTable.orderId,
      status: agentCommissionRecordsTable.status,
      amount: agentCommissionRecordsTable.amount,
      model: agentCommissionRecordsTable.model,
      calculationNote: agentCommissionRecordsTable.calculationNote,
      earnedAt: agentCommissionRecordsTable.earnedAt,
      createdAt: agentCommissionRecordsTable.createdAt,
      orderProductName: ordersTable.productName,
      orderStatus: ordersTable.status,
    })
    .from(agentCommissionRecordsTable)
    .leftJoin(ordersTable, eq(ordersTable.id, agentCommissionRecordsTable.orderId))
    .where(eq(agentCommissionRecordsTable.agentProfileId, profile.id))
    .orderBy(desc(agentCommissionRecordsTable.createdAt));

  const totals = await db
    .select({
      estimated: sql<string>`COALESCE(SUM(CASE WHEN status = 'estimated' THEN amount ELSE 0 END),0)::text`,
      earned: sql<string>`COALESCE(SUM(CASE WHEN status IN ('earned','approved_for_payout') THEN amount ELSE 0 END),0)::text`,
      availableForPayout: sql<string>`COALESCE(SUM(CASE WHEN status = 'approved_for_payout' THEN amount ELSE 0 END),0)::text`,
      paid: sql<string>`COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END),0)::text`,
    })
    .from(agentCommissionRecordsTable)
    .where(eq(agentCommissionRecordsTable.agentProfileId, profile.id));

  res.json({ records, totals: totals[0] ?? null });
});

// ── GET /agent/payouts ────────────────────────────────────────────────────
router.get('/agent/payouts', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const payouts = await db
    .select()
    .from(agentPayoutsTable)
    .where(eq(agentPayoutsTable.agentProfileId, profile.id))
    .orderBy(desc(agentPayoutsTable.createdAt));

  const methods = await db
    .select()
    .from(agentPayoutMethodsTable)
    .where(eq(agentPayoutMethodsTable.agentProfileId, profile.id));

  res.json({ payouts, methods });
});

// ── POST /agent/payouts/request ───────────────────────────────────────────
router.post('/agent/payouts/request', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const { payoutMethodId, note } = req.body as { payoutMethodId?: number; note?: string };

  // Find all approved-for-payout records
  const approvedRecords = await db
    .select({ id: agentCommissionRecordsTable.id, amount: agentCommissionRecordsTable.amount })
    .from(agentCommissionRecordsTable)
    .where(and(
      eq(agentCommissionRecordsTable.agentProfileId, profile.id),
      eq(agentCommissionRecordsTable.status, 'approved_for_payout'),
    ));

  if (approvedRecords.length === 0) {
    res.status(400).json({ error: 'No approved commission to pay out' });
    return;
  }

  const total = approvedRecords.reduce((s, r) => s + parseFloat(r.amount), 0);

  const [payout] = await db.insert(agentPayoutsTable).values({
    agentProfileId: profile.id,
    payoutMethodId: payoutMethodId ?? null,
    amount: total.toFixed(2),
    commissionRecordIds: approvedRecords.map((r) => r.id),
    note: note ?? null,
  }).returning();

  res.status(201).json({ payout });
});

// ── GET /agent/agreement ──────────────────────────────────────────────────
router.get('/agent/agreement', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const [agreement] = await db
    .select()
    .from(agentAgreementsTable)
    .where(eq(agentAgreementsTable.agentProfileId, profile.id))
    .orderBy(desc(agentAgreementsTable.createdAt))
    .limit(1);

  res.json({ agreement: agreement ?? null });
});

// ── POST /agent/agreement/:id/accept ─────────────────────────────────────
router.post('/agent/agreement/:id/accept', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const agreementId = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(agreementId)) { res.status(400).json({ error: 'Invalid agreement id' }); return; }

  const [agreement] = await db
    .select()
    .from(agentAgreementsTable)
    .where(and(eq(agentAgreementsTable.id, agreementId), eq(agentAgreementsTable.agentProfileId, profile.id)));
  if (!agreement) { res.status(404).json({ error: 'Agreement not found' }); return; }
  if (agreement.status === 'accepted') { res.status(409).json({ error: 'Already accepted' }); return; }

  const { acceptedName } = req.body as { acceptedName: string };
  if (!acceptedName?.trim()) {
    res.status(400).json({ error: 'acceptedName is required' });
    return;
  }

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket.remoteAddress ?? null;
  const ua = req.headers['user-agent'] ?? null;

  const [updated] = await db
    .update(agentAgreementsTable)
    .set({ status: 'accepted', acceptedAt: new Date(), acceptedName: acceptedName.trim(), acceptedIp: ip, acceptedUserAgent: ua })
    .where(eq(agentAgreementsTable.id, agreementId))
    .returning();

  res.json({ agreement: updated });
});

// ── GET /agent/referral ───────────────────────────────────────────────────
router.get('/agent/referral', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const referrals = await db
    .select({
      id: agentReferralsTable.id,
      referredUserId: agentReferralsTable.referredUserId,
      createdAt: agentReferralsTable.createdAt,
      email: usersTable.email,
    })
    .from(agentReferralsTable)
    .leftJoin(usersTable, eq(usersTable.id, agentReferralsTable.referredUserId))
    .where(eq(agentReferralsTable.agentProfileId, profile.id))
    .orderBy(desc(agentReferralsTable.createdAt));

  const baseUrl = 'https://dalboiyofaido.com';
  res.json({
    agentId: profile.agentId,
    referralCode: profile.referralCode,
    referralLink: `${baseUrl}/register?agent=${profile.referralCode}`,
    referrals,
  });
});

// ── GET /agents/leaderboard — Public ─────────────────────────────────────
router.get('/agents/leaderboard', async (req, res): Promise<void> => {
  const base = db
    .select({
      id: agentProfilesTable.id,
      agentId: agentProfilesTable.agentId,
      fullName: agentProfilesTable.fullName,
      city: agentProfilesTable.city,
      rating: agentProfilesTable.rating,
      badge: agentProfilesTable.badge,
      ordersCompleted: agentProfilesTable.ordersCompleted,
      customersHelped: agentProfilesTable.customersHelped,
      approvedAt: agentProfilesTable.approvedAt,
      agentLocationType: agentProfilesTable.agentLocationType,
      countryCode: agentProfilesTable.countryCode,
      countryName: agentProfilesTable.countryName,
      serviceAreas: agentProfilesTable.serviceAreas,
      // live order count for leaderboard accuracy
      liveOrdersCompleted: sql<number>`(
        SELECT COUNT(*) FROM orders
        WHERE assisted_by_agent_id = agent_profiles.id
        AND status IN ('delivered','completed','payment_confirmed','processing','shipped')
      )::int`,
    })
    .from(agentProfilesTable)
    .where(eq(agentProfilesTable.status, 'active'));

  const all = await base.orderBy(desc(agentProfilesTable.ordersCompleted));

  const topLocal = all.filter(a => a.agentLocationType !== 'diaspora').slice(0, 10);
  const topDiaspora = all.filter(a => a.agentLocationType === 'diaspora').slice(0, 10);
  const highestRated = [...all]
    .filter(a => parseFloat(a.rating) > 0)
    .sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating))
    .slice(0, 10);
  const mostOrders = [...all]
    .sort((a, b) => (b.liveOrdersCompleted ?? 0) - (a.liveOrdersCompleted ?? 0))
    .slice(0, 10);

  res.json({ topLocal, topDiaspora, highestRated, mostOrders });
});

// ── GET /agents/:agentId — Public agent profile ────────────────────────────
router.get('/agents/:agentId', async (req, res): Promise<void> => {
  const agentId = req.params['agentId'] ?? '';
  const [agent] = await db
    .select({
      id: agentProfilesTable.id,
      agentId: agentProfilesTable.agentId,
      fullName: agentProfilesTable.fullName,
      city: agentProfilesTable.city,
      status: agentProfilesTable.status,
      rating: agentProfilesTable.rating,
      badge: agentProfilesTable.badge,
      ordersCompleted: agentProfilesTable.ordersCompleted,
      customersHelped: agentProfilesTable.customersHelped,
      approvedAt: agentProfilesTable.approvedAt,
      agentLocationType: agentProfilesTable.agentLocationType,
      countryCode: agentProfilesTable.countryCode,
      countryName: agentProfilesTable.countryName,
      serviceAreas: agentProfilesTable.serviceAreas,
      liveOrdersCompleted: sql<number>`(
        SELECT COUNT(*) FROM orders
        WHERE assisted_by_agent_id = agent_profiles.id
        AND status IN ('delivered','completed','payment_confirmed','processing','shipped')
      )::int`,
    })
    .from(agentProfilesTable)
    .where(and(eq(agentProfilesTable.agentId, agentId), eq(agentProfilesTable.status, 'active')));

  if (!agent) { res.status(404).json({ error: 'Agent not found' }); return; }
  res.json({ agent });
});

// ── GET /agent/customers/search ───────────────────────────────────────────
// For assisted order creation: search customers linked to this agent
router.get('/agent/customers/search', async (req, res): Promise<void> => {
  if (!requireAgent(req, res)) return;
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.userId, req.user!.id));
  if (!profile) { res.status(404).json({ error: 'Agent profile not found' }); return; }

  const q = String(req.query['q'] ?? '').trim().toLowerCase();
  const customers = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    })
    .from(agentCustomerLinksTable)
    .innerJoin(usersTable, eq(usersTable.id, agentCustomerLinksTable.customerId))
    .where(and(
      eq(agentCustomerLinksTable.agentProfileId, profile.id),
      q ? sql`(LOWER(users.email) LIKE ${'%' + q + '%'} OR LOWER(users.first_name) LIKE ${'%' + q + '%'})` : sql`TRUE`,
    ))
    .limit(20);

  res.json({ customers });
});

export default router;
