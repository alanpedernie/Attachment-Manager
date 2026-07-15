/**
 * Admin agent management routes (mounted under /admin)
 * All routes require role=admin.
 */
import { Router, type IRouter, type Request, type Response } from 'express';
import { eq, and, desc, sql, asc, inArray } from 'drizzle-orm';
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
  auditLogsTable,
  ordersTable,
} from '@workspace/db';
import { calculateCommission } from '../lib/commission';

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response): boolean {
  if (!req.isAuthenticated()) { res.status(401).json({ error: 'Unauthorized' }); return false; }
  if (req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return false; }
  return true;
}

async function writeAuditLog(actorId: string, action: string, targetType: string, targetId: string, oldValue: unknown, newValue: unknown, note?: string, ip?: string) {
  await db.insert(auditLogsTable).values({ actorId, action, targetType, targetId, oldValue, newValue, note: note ?? null, ipAddress: ip ?? null });
}

function nextAgentId(count: number): string {
  return `DIF-AG-${String(count + 1).padStart(5, '0')}`;
}

// ── GET /admin/agents ─────────────────────────────────────────────────────
router.get('/admin/agents', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const { status } = req.query as { status?: string };

  // Applications
  let appsQuery = db
    .select({
      id: agentApplicationsTable.id,
      userId: agentApplicationsTable.userId,
      fullName: agentApplicationsTable.fullName,
      city: agentApplicationsTable.city,
      district: agentApplicationsTable.district,
      mobileNumber: agentApplicationsTable.mobileNumber,
      zaadNumber: agentApplicationsTable.zaadNumber,
      edarahabNumber: agentApplicationsTable.edarahabNumber,
      whyAgent: agentApplicationsTable.whyAgent,
      experience: agentApplicationsTable.experience,
      languagesSpoken: agentApplicationsTable.languagesSpoken,
      idDocumentPath: agentApplicationsTable.idDocumentPath,
      adminNotes: agentApplicationsTable.adminNotes,
      status: agentApplicationsTable.status,
      applicationStage: agentApplicationsTable.applicationStage,
      createdAt: agentApplicationsTable.createdAt,
      email: usersTable.email,
    })
    .from(agentApplicationsTable)
    .leftJoin(usersTable, eq(usersTable.id, agentApplicationsTable.userId))
    .orderBy(desc(agentApplicationsTable.createdAt))
    .$dynamic();

  if (status) {
    appsQuery = appsQuery.where(eq(agentApplicationsTable.status, status)) as typeof appsQuery;
  }
  const applications = await appsQuery;

  // Approved agent profiles
  const profiles = await db
    .select({
      id: agentProfilesTable.id,
      userId: agentProfilesTable.userId,
      agentId: agentProfilesTable.agentId,
      referralCode: agentProfilesTable.referralCode,
      status: agentProfilesTable.status,
      city: agentProfilesTable.city,
      approvedAt: agentProfilesTable.approvedAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      role: usersTable.role,
      rating: agentProfilesTable.rating,
      customerCount: sql<number>`(SELECT COUNT(*) FROM agent_customer_links WHERE agent_profile_id = agent_profiles.id)::int`,
      orderCount: sql<number>`(SELECT COUNT(DISTINCT o.id) FROM orders o INNER JOIN agent_customer_links acl ON acl.customer_id = o.customer_id WHERE acl.agent_profile_id = agent_profiles.id)::int`,
      earnedCommission: sql<string>`COALESCE((SELECT SUM(amount) FROM agent_commission_records WHERE agent_profile_id = agent_profiles.id AND status IN ('earned','approved_for_payout','paid')), 0)::text`,
    })
    .from(agentProfilesTable)
    .leftJoin(usersTable, eq(usersTable.id, agentProfilesTable.userId))
    .orderBy(asc(agentProfilesTable.agentId));

  res.json({ applications, profiles });
});

// ── GET /admin/agents/:id ─────────────────────────────────────────────────
router.get('/admin/agents/:id', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const [profileRow] = await db
    .select({
      id: agentProfilesTable.id,
      userId: agentProfilesTable.userId,
      agentId: agentProfilesTable.agentId,
      referralCode: agentProfilesTable.referralCode,
      status: agentProfilesTable.status,
      city: agentProfilesTable.city,
      territory: agentProfilesTable.territory,
      fullName: agentProfilesTable.fullName,
      rating: agentProfilesTable.rating,
      approvedBy: agentProfilesTable.approvedBy,
      approvedAt: agentProfilesTable.approvedAt,
      suspendedAt: agentProfilesTable.suspendedAt,
      suspensionReason: agentProfilesTable.suspensionReason,
      createdAt: agentProfilesTable.createdAt,
      updatedAt: agentProfilesTable.updatedAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      role: usersTable.role,
    })
    .from(agentProfilesTable)
    .leftJoin(usersTable, eq(usersTable.id, agentProfilesTable.userId))
    .where(eq(agentProfilesTable.id, id));
  if (!profileRow) { res.status(404).json({ error: 'Agent not found' }); return; }
  const profile = profileRow;

  const [plan] = await db.select().from(agentCommissionPlansTable)
    .where(and(eq(agentCommissionPlansTable.agentProfileId, id), eq(agentCommissionPlansTable.active, true))).limit(1);
  const agreements = await db.select().from(agentAgreementsTable)
    .where(eq(agentAgreementsTable.agentProfileId, id)).orderBy(desc(agentAgreementsTable.createdAt));
  const customers = await db
    .select({ id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName, lastName: usersTable.lastName, linkedAt: agentCustomerLinksTable.linkedAt })
    .from(agentCustomerLinksTable)
    .innerJoin(usersTable, eq(usersTable.id, agentCustomerLinksTable.customerId))
    .where(eq(agentCustomerLinksTable.agentProfileId, id));
  const commissionRecords = await db.select({
    id: agentCommissionRecordsTable.id,
    orderId: agentCommissionRecordsTable.orderId,
    status: agentCommissionRecordsTable.status,
    amount: agentCommissionRecordsTable.amount,
    model: agentCommissionRecordsTable.model,
    calculationNote: agentCommissionRecordsTable.calculationNote,
    createdAt: agentCommissionRecordsTable.createdAt,
  }).from(agentCommissionRecordsTable).where(eq(agentCommissionRecordsTable.agentProfileId, id)).orderBy(desc(agentCommissionRecordsTable.createdAt)).limit(50);
  const payouts = await db.select().from(agentPayoutsTable).where(eq(agentPayoutsTable.agentProfileId, id)).orderBy(desc(agentPayoutsTable.createdAt));
  const auditLogs = await db.select().from(auditLogsTable)
    .where(and(eq(auditLogsTable.targetType, 'agent'), eq(auditLogsTable.targetId, String(id))))
    .orderBy(desc(auditLogsTable.createdAt)).limit(50);
  const payoutMethods = await db.select().from(agentPayoutMethodsTable).where(eq(agentPayoutMethodsTable.agentProfileId, id));

  // Fetch the original application for the Application tab
  const [application] = await db.select({
    id: agentApplicationsTable.id,
    fullName: agentApplicationsTable.fullName,
    mobileNumber: agentApplicationsTable.mobileNumber,
    zaadNumber: agentApplicationsTable.zaadNumber,
    edarahabNumber: agentApplicationsTable.edarahabNumber,
    whatsappNumber: agentApplicationsTable.whatsappNumber,
    city: agentApplicationsTable.city,
    district: agentApplicationsTable.district,
    businessName: agentApplicationsTable.businessName,
    experience: agentApplicationsTable.experience,
    whyAgent: agentApplicationsTable.whyAgent,
    languagesSpoken: agentApplicationsTable.languagesSpoken,
    productCategories: agentApplicationsTable.productCategories,
    idDocumentPath: agentApplicationsTable.idDocumentPath,
    adminNotes: agentApplicationsTable.adminNotes,
    status: agentApplicationsTable.status,
    createdAt: agentApplicationsTable.createdAt,
  }).from(agentApplicationsTable)
    .where(and(eq(agentApplicationsTable.userId, profileRow.userId ?? ''), eq(agentApplicationsTable.status, 'approved')))
    .orderBy(desc(agentApplicationsTable.createdAt))
    .limit(1);

  res.json({ profile, plan: plan ?? null, agreements, customers, commissionRecords, payouts, auditLogs, payoutMethods, application: application ?? null });
});

// ── POST /admin/agents/:id/rating ─────────────────────────────────────────
router.post('/admin/agents/:id/rating', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const { rating } = req.body as { rating: number };
  if (typeof rating !== 'number' || rating < 0 || rating > 5) {
    res.status(400).json({ error: 'Rating must be a number between 0 and 5' }); return;
  }
  const [profile] = await db.update(agentProfilesTable)
    .set({ rating: rating.toFixed(2) })
    .where(eq(agentProfilesTable.id, id))
    .returning({ id: agentProfilesTable.id, rating: agentProfilesTable.rating });
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }
  res.json({ profile });
});

// ── GET /admin/agents/applications/:id ───────────────────────────────────
router.get('/admin/agents/applications/:id', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const [app] = await db.select().from(agentApplicationsTable)
    .leftJoin(usersTable, eq(usersTable.id, agentApplicationsTable.userId))
    .where(eq(agentApplicationsTable.id, id));
  if (!app) { res.status(404).json({ error: 'Application not found' }); return; }
  res.json({ application: app });
});

// ── POST /admin/agents/applications/:id/approve ───────────────────────────
router.post('/admin/agents/applications/:id/approve', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const appId = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(appId)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const [app] = await db.select().from(agentApplicationsTable).where(eq(agentApplicationsTable.id, appId));
  if (!app) { res.status(404).json({ error: 'Application not found' }); return; }
  if (app.status !== 'pending' && app.status !== 'more_info_required') {
    res.status(409).json({ error: 'Application is not in a reviewable state' }); return;
  }

  // Generate agent ID
  const [{ count }] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(agentProfilesTable);
  const agentId = nextAgentId(count);

  // Create agent profile — copy key fields from the application
  const [profile] = await db.insert(agentProfilesTable).values({
    userId: app.userId,
    agentId,
    referralCode: agentId,
    fullName: app.fullName,
    city: app.city,
    agentLocationType: app.agentLocationType ?? 'local',
    countryCode: app.countryCode ?? null,
    countryName: app.countryName ?? null,
    phoneE164: app.phoneE164 ?? null,
    serviceAreas: app.serviceAreas ?? null,
    approvedBy: req.user!.id,
    approvedAt: new Date(),
  }).returning();

  // Update application + user role
  await db.update(agentApplicationsTable).set({ status: 'approved', reviewedBy: req.user!.id, reviewedAt: new Date() }).where(eq(agentApplicationsTable.id, appId));
  await db.update(usersTable).set({ role: 'agent' }).where(eq(usersTable.id, app.userId));

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'agent_approved', 'agent', String(profile.id), { applicationId: appId }, { agentId, profileId: profile.id }, undefined, ip);

  res.status(201).json({ profile });
});

// ── POST /admin/agents/applications/:id/reject ────────────────────────────
router.post('/admin/agents/applications/:id/reject', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const appId = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(appId)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const { reason } = req.body as { reason?: string };
  const [app] = await db.select().from(agentApplicationsTable).where(eq(agentApplicationsTable.id, appId));
  if (!app) { res.status(404).json({ error: 'Application not found' }); return; }

  await db.update(agentApplicationsTable).set({
    status: 'rejected', adminNotes: reason ?? null, reviewedBy: req.user!.id, reviewedAt: new Date(),
  }).where(eq(agentApplicationsTable.id, appId));

  // Reset role to customer
  await db.update(usersTable).set({ role: 'customer' }).where(eq(usersTable.id, app.userId));

  res.json({ ok: true });
});

// ── POST /admin/agents/applications/:id/more-info ─────────────────────────
router.post('/admin/agents/applications/:id/more-info', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const appId = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(appId)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const { note } = req.body as { note?: string };
  await db.update(agentApplicationsTable).set({ status: 'more_info_required', adminNotes: note ?? null }).where(eq(agentApplicationsTable.id, appId));
  res.json({ ok: true });
});

// ── POST /admin/agents/:id/suspend ────────────────────────────────────────
router.post('/admin/agents/:id/suspend', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const { reason } = req.body as { reason?: string };

  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.id, id));
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }

  await db.update(agentProfilesTable).set({ status: 'suspended', suspendedAt: new Date(), suspensionReason: reason ?? null }).where(eq(agentProfilesTable.id, id));
  await db.update(usersTable).set({ role: 'customer' }).where(eq(usersTable.id, profile.userId));

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'suspension', 'agent', String(id), { status: 'active' }, { status: 'suspended', reason }, undefined, ip);
  res.json({ ok: true });
});

// ── POST /admin/agents/:id/reactivate ─────────────────────────────────────
router.post('/admin/agents/:id/reactivate', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.id, id));
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }

  await db.update(agentProfilesTable).set({ status: 'active', suspendedAt: null, suspensionReason: null }).where(eq(agentProfilesTable.id, id));
  await db.update(usersTable).set({ role: 'agent' }).where(eq(usersTable.id, profile.userId));

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'reactivation', 'agent', String(id), { status: profile.status }, { status: 'active' }, undefined, ip);
  res.json({ ok: true });
});

// ── POST /admin/agents/:id/upgrade ────────────────────────────────────────
router.post('/admin/agents/:id/upgrade', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.id, id));
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }

  const [user] = await db.select({ role: usersTable.role }).from(usersTable).where(eq(usersTable.id, profile.userId));
  await db.update(usersTable).set({ role: 'senior_agent' }).where(eq(usersTable.id, profile.userId));

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'role_changed', 'agent', String(id), { role: user?.role }, { role: 'senior_agent' }, undefined, ip);
  res.json({ ok: true });
});

// ── POST /admin/agents/:id/commission-plan ────────────────────────────────
router.post('/admin/agents/:id/commission-plan', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const [profile] = await db.select().from(agentProfilesTable).where(eq(agentProfilesTable.id, id));
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }

  // Deactivate existing plan
  await db.update(agentCommissionPlansTable).set({ active: false }).where(and(eq(agentCommissionPlansTable.agentProfileId, id), eq(agentCommissionPlansTable.active, true)));

  const { model, fixedAmount, percentRate, percentBase, tiers, volumeTiers, categoryRates, commissionTrigger, minimumPayout, payoutSchedule, customTriggerLabel } = req.body as Record<string, unknown>;

  if (!model) { res.status(400).json({ error: 'model is required' }); return; }

  const [plan] = await db.insert(agentCommissionPlansTable).values({
    agentProfileId: id,
    model: String(model),
    fixedAmount: fixedAmount != null ? String(fixedAmount) : null,
    percentRate: percentRate != null ? String(percentRate) : null,
    percentBase: percentBase != null ? String(percentBase) : null,
    tiers: tiers ?? null,
    volumeTiers: volumeTiers ?? null,
    categoryRates: categoryRates ?? null,
    commissionTrigger: commissionTrigger ? String(commissionTrigger) : 'payment_confirmed',
    customTriggerLabel: customTriggerLabel ? String(customTriggerLabel) : null,
    minimumPayout: minimumPayout != null ? String(minimumPayout) : '0',
    payoutSchedule: payoutSchedule ? String(payoutSchedule) : 'monthly',
    createdBy: req.user!.id,
  }).returning();

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'commission_changed', 'agent', String(id), null, { model, planId: plan.id }, undefined, ip);

  res.status(201).json({ plan });
});

// ── POST /admin/agents/:id/agreement ─────────────────────────────────────
router.post('/admin/agents/:id/agreement', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const { title, contentHtml, version, startDate, endDate, territory, approvedCategories, cancellationRules, terminationNoticeDays } = req.body as Record<string, unknown>;
  if (!title || !contentHtml || !version) { res.status(400).json({ error: 'title, contentHtml and version are required' }); return; }

  const [agreement] = await db.insert(agentAgreementsTable).values({
    agentProfileId: id,
    title: String(title),
    contentHtml: String(contentHtml),
    version: String(version),
    startDate: startDate ? String(startDate) : null,
    endDate: endDate ? String(endDate) : null,
    territory: territory ? String(territory) : null,
    approvedCategories: Array.isArray(approvedCategories) ? approvedCategories as string[] : null,
    cancellationRules: cancellationRules ? String(cancellationRules) : null,
    terminationNoticeDays: terminationNoticeDays ? Number(terminationNoticeDays) : null,
    createdBy: req.user!.id,
  }).returning();

  res.status(201).json({ agreement });
});

// ── POST /admin/agents/:id/customers/link ─────────────────────────────────
router.post('/admin/agents/:id/customers/link', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const { customerId, note } = req.body as { customerId: string; note?: string };
  if (!customerId) { res.status(400).json({ error: 'customerId is required' }); return; }

  // Check the customer exists
  const [customer] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.id, customerId));
  if (!customer) { res.status(404).json({ error: 'Customer not found' }); return; }

  const [link] = await db.insert(agentCustomerLinksTable).values({
    agentProfileId: id, customerId, linkedBy: req.user!.id, note: note ?? null,
  }).onConflictDoNothing({ target: agentCustomerLinksTable.customerId }).returning();

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'customer_linked', 'agent', String(id), null, { customerId }, note, ip);
  res.status(201).json({ link: link ?? null });
});

// ── POST /admin/agents/:id/payouts/:payoutId/approve ──────────────────────
router.post('/admin/agents/:id/payouts/:payoutId/approve', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const payoutId = parseInt(req.params['payoutId'] ?? '', 10);
  if (isNaN(payoutId)) { res.status(400).json({ error: 'Invalid payoutId' }); return; }

  const { proofPath } = req.body as { proofPath?: string };
  const [payout] = await db.update(agentPayoutsTable)
    .set({ status: 'paid', approvedBy: req.user!.id, approvedAt: new Date(), paidAt: new Date(), proofPath: proofPath ?? null })
    .where(eq(agentPayoutsTable.id, payoutId))
    .returning();

  // Mark commission records as paid
  if (payout.commissionRecordIds?.length) {
    await db.update(agentCommissionRecordsTable)
      .set({ status: 'paid', paidAt: new Date() })
      .where(inArray(agentCommissionRecordsTable.id, payout.commissionRecordIds));
  }

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'payout_status_changed', 'agent', String(req.params['id']), { status: 'requested' }, { status: 'paid', payoutId }, undefined, ip);
  res.json({ payout });
});

// ── POST /admin/agents/commission/approve/:recordId ───────────────────────
router.post('/admin/agents/commission/approve/:recordId', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const recordId = parseInt(req.params['recordId'] ?? '', 10);
  if (isNaN(recordId)) { res.status(400).json({ error: 'Invalid recordId' }); return; }

  const [record] = await db.update(agentCommissionRecordsTable)
    .set({ status: 'approved_for_payout', approvedBy: req.user!.id, approvedAt: new Date() })
    .where(eq(agentCommissionRecordsTable.id, recordId))
    .returning();

  res.json({ record });
});

// ── POST /admin/agents/commission/reverse/:recordId ───────────────────────
router.post('/admin/agents/commission/reverse/:recordId', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const recordId = parseInt(req.params['recordId'] ?? '', 10);
  if (isNaN(recordId)) { res.status(400).json({ error: 'Invalid recordId' }); return; }
  const { reason } = req.body as { reason?: string };

  const [record] = await db.update(agentCommissionRecordsTable)
    .set({ status: 'reversed', reversedAt: new Date(), reversalReason: reason ?? null })
    .where(eq(agentCommissionRecordsTable.id, recordId))
    .returning();

  res.json({ record });
});

// ── Trigger commission for an order ──────────────────────────────────────
// Called internally when an order hits a commission trigger milestone.
// Also exposed as POST /admin/agents/commission/trigger-order
router.post('/admin/agents/commission/trigger-order', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const { orderId, triggerType, productValue, totalOrderValue } = req.body as {
    orderId: number; triggerType: string; productValue: number; totalOrderValue: number;
  };
  if (!orderId) { res.status(400).json({ error: 'orderId is required' }); return; }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) { res.status(404).json({ error: 'Order not found' }); return; }

  // Find the agent linked to this customer
  const [link] = await db.select({ agentProfileId: agentCustomerLinksTable.agentProfileId })
    .from(agentCustomerLinksTable)
    .where(eq(agentCustomerLinksTable.customerId, order.customerId));
  if (!link) { res.json({ ok: true, message: 'No agent linked to this customer' }); return; }

  const [plan] = await db.select().from(agentCommissionPlansTable)
    .where(and(eq(agentCommissionPlansTable.agentProfileId, link.agentProfileId), eq(agentCommissionPlansTable.active, true)))
    .limit(1);
  if (!plan) { res.json({ ok: true, message: 'No active commission plan for agent' }); return; }

  // Skip if wrong trigger
  if (plan.commissionTrigger !== triggerType && plan.commissionTrigger !== 'custom') {
    res.json({ ok: true, message: `Trigger mismatch: plan=${plan.commissionTrigger} event=${triggerType}` }); return;
  }

  const result = calculateCommission({
    model: plan.model,
    fixedAmount: plan.fixedAmount,
    percentRate: plan.percentRate,
    percentBase: plan.percentBase,
    tiers: plan.tiers as any,
    volumeTiers: plan.volumeTiers as any,
    categoryRates: plan.categoryRates as any,
    quantity: order.quantity,
    productValue: productValue ?? 0,
    totalOrderValue: totalOrderValue ?? 0,
    productCategory: order.productName?.toLowerCase() ?? null,
  });

  // Upsert commission record (idempotent on orderId + agentProfileId)
  const [record] = await db.insert(agentCommissionRecordsTable).values({
    agentProfileId: link.agentProfileId,
    orderId,
    planId: plan.id,
    status: 'earned',
    amount: result.amount.toFixed(4),
    model: result.model,
    baseValue: result.baseValue.toFixed(4),
    rateApplied: result.rateApplied.toFixed(4),
    itemCount: result.itemCount,
    calculationNote: result.calculationNote,
    earnedAt: new Date(),
  }).onConflictDoNothing().returning();

  res.json({ ok: true, record: record ?? null, calculation: result });
});

// ── PATCH /admin/agents/applications/:id/stage ───────────────────────────
router.patch('/admin/agents/applications/:id/stage', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const VALID_STAGES = ['submitted', 'under_review', 'identity_verification', 'interview', 'approved', 'active'];
  const { stage } = req.body as { stage: string };
  if (!VALID_STAGES.includes(stage)) {
    res.status(400).json({ error: `stage must be one of: ${VALID_STAGES.join(', ')}` }); return;
  }

  const [app] = await db
    .update(agentApplicationsTable)
    .set({ applicationStage: stage })
    .where(eq(agentApplicationsTable.id, id))
    .returning({ id: agentApplicationsTable.id, applicationStage: agentApplicationsTable.applicationStage });

  if (!app) { res.status(404).json({ error: 'Application not found' }); return; }
  res.json({ application: app });
});

// ── PATCH /admin/agents/:id/badge ─────────────────────────────────────────
router.patch('/admin/agents/:id/badge', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const VALID_BADGES = ['new_agent', 'verified', 'trusted', 'gold', 'platinum'];
  const { badge } = req.body as { badge: string };
  if (!VALID_BADGES.includes(badge)) {
    res.status(400).json({ error: `badge must be one of: ${VALID_BADGES.join(', ')}` }); return;
  }

  const [profile] = await db
    .update(agentProfilesTable)
    .set({ badge })
    .where(eq(agentProfilesTable.id, id))
    .returning({ id: agentProfilesTable.id, badge: agentProfilesTable.badge });

  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }
  res.json({ profile });
});

// ── GET /admin/agents/audit-logs ──────────────────────────────────────────
router.get('/admin/agents/audit-logs', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const logs = await db.select({
    id: auditLogsTable.id,
    actorId: auditLogsTable.actorId,
    action: auditLogsTable.action,
    targetType: auditLogsTable.targetType,
    targetId: auditLogsTable.targetId,
    note: auditLogsTable.note,
    createdAt: auditLogsTable.createdAt,
    actorEmail: usersTable.email,
  })
    .from(auditLogsTable)
    .leftJoin(usersTable, eq(usersTable.id, auditLogsTable.actorId))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(200);
  res.json({ logs });
});

// ── GET /admin/test-data-report ───────────────────────────────────────────
// Diagnostic: list test/seed users and their associated rows.
// Remove after use.
router.get('/admin/test-data-report', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const TEST_PATTERN_QUERY = `(email ILIKE '%dalbotest.io%' OR email ILIKE '%test-agent-%' OR email ILIKE '%test-cust-%')`;

  const testUsers = await db
    .select({ id: usersTable.id, email: usersTable.email, role: usersTable.role, createdAt: usersTable.createdAt })
    .from(usersTable)
    .where(sql`(${usersTable.email} ILIKE ${'%dalbotest.io%'} OR ${usersTable.email} ILIKE ${'%test-agent-%'} OR ${usersTable.email} ILIKE ${'%test-cust-%'})`);

  const testUserIds = testUsers.map(u => u.id);

  const testApplications = testUserIds.length
    ? await db
        .select({ id: agentApplicationsTable.id, userId: agentApplicationsTable.userId, fullName: agentApplicationsTable.fullName, status: agentApplicationsTable.status, createdAt: agentApplicationsTable.createdAt })
        .from(agentApplicationsTable)
        .where(inArray(agentApplicationsTable.userId, testUserIds))
    : [];

  const allApplications = await db
    .select({ id: agentApplicationsTable.id, userId: agentApplicationsTable.userId, fullName: agentApplicationsTable.fullName, status: agentApplicationsTable.status, createdAt: agentApplicationsTable.createdAt })
    .from(agentApplicationsTable)
    .orderBy(desc(agentApplicationsTable.createdAt));

  const realApplications = allApplications.filter(a => !testUserIds.includes(a.userId));

  res.json({ testUsers, testApplications, allApplicationsCount: allApplications.length, realApplications });
});

// ── DELETE /admin/purge-test-data ─────────────────────────────────────────
// One-time endpoint: deletes all test/seed rows.
// Identifies test users by email pattern: %dalbotest.io%, test-agent-%, test-cust-%.
// Admin-only. Remove this endpoint after use.
router.delete('/admin/purge-test-data', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  // Find test user IDs
  const testUsers = await db
    .select({ id: usersTable.id, email: usersTable.email })
    .from(usersTable)
    .where(sql`(${usersTable.email} ILIKE ${'%dalbotest.io%'} OR ${usersTable.email} ILIKE ${'%test-agent-%'} OR ${usersTable.email} ILIKE ${'%test-cust-%'})`);

  const testUserIds = testUsers.map(u => u.id);
  if (!testUserIds.length) {
    res.json({ message: 'No test users found — nothing to purge.', deleted: {} });
    return;
  }

  const testAgentProfiles = await db
    .select({ id: agentProfilesTable.id })
    .from(agentProfilesTable)
    .where(inArray(agentProfilesTable.userId, testUserIds));
  const testProfileIds = testAgentProfiles.map(p => p.id);

  let deleted: Record<string, number> = {};

  // Delete in FK dependency order
  if (testUserIds.length) {
    const r1 = await db.delete(auditLogsTable).where(inArray(auditLogsTable.actorId, testUserIds));
    deleted['audit_logs_by_actor'] = (r1 as any).rowCount ?? 0;
  }
  if (testProfileIds.length) {
    const r2 = await db.delete(agentCustomerLinksTable).where(inArray(agentCustomerLinksTable.agentProfileId, testProfileIds));
    deleted['agent_customer_links'] = (r2 as any).rowCount ?? 0;
    const r3 = await db.delete(agentCommissionRecordsTable).where(inArray(agentCommissionRecordsTable.agentProfileId, testProfileIds));
    deleted['agent_commission_records'] = (r3 as any).rowCount ?? 0;
    const r4 = await db.delete(agentPayoutsTable).where(inArray(agentPayoutsTable.agentProfileId, testProfileIds));
    deleted['agent_payouts'] = (r4 as any).rowCount ?? 0;
    const r5 = await db.delete(agentPayoutMethodsTable).where(inArray(agentPayoutMethodsTable.agentProfileId, testProfileIds));
    deleted['agent_payout_methods'] = (r5 as any).rowCount ?? 0;
    const r6 = await db.delete(agentAgreementsTable).where(inArray(agentAgreementsTable.agentProfileId, testProfileIds));
    deleted['agent_agreements'] = (r6 as any).rowCount ?? 0;
    const r7 = await db.delete(agentCommissionPlansTable).where(inArray(agentCommissionPlansTable.agentProfileId, testProfileIds));
    deleted['agent_commission_plans'] = (r7 as any).rowCount ?? 0;
    const r8 = await db.delete(agentProfilesTable).where(inArray(agentProfilesTable.id, testProfileIds));
    deleted['agent_profiles'] = (r8 as any).rowCount ?? 0;
  }
  if (testUserIds.length) {
    const r9 = await db.delete(agentApplicationsTable).where(inArray(agentApplicationsTable.userId, testUserIds));
    deleted['agent_applications'] = (r9 as any).rowCount ?? 0;
    const r10 = await db.delete(usersTable).where(inArray(usersTable.id, testUserIds));
    deleted['users'] = (r10 as any).rowCount ?? 0;
  }

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'purge_test_data', 'system', 'test_users', { testUserIds }, { deleted }, 'Purged test/seed data', ip);

  res.json({ message: 'Test data purged.', testUsers: testUsers.map(u => u.email), deleted });
});

export default router;
