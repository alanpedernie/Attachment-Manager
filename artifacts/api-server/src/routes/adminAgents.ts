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
import { sendTrackedEmail } from '../lib/send-tracked-email.js';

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
      // Diaspora / international fields
      agentLocationType: agentApplicationsTable.agentLocationType,
      countryCode: agentApplicationsTable.countryCode,
      countryName: agentApplicationsTable.countryName,
      phoneE164: agentApplicationsTable.phoneE164,
      whatsappE164: agentApplicationsTable.whatsappE164,
      serviceAreas: agentApplicationsTable.serviceAreas,
      preferredPayoutMethod: agentApplicationsTable.preferredPayoutMethod,
      connectionToSomaliland: agentApplicationsTable.connectionToSomaliland,
      payoutCountry: agentApplicationsTable.payoutCountry,
      payoutAccountHolder: agentApplicationsTable.payoutAccountHolder,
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

  // If already approved, return existing profile (idempotent)
  if (app.status === 'approved') {
    const [existing] = await db
      .select({
        id: agentProfilesTable.id,
        userId: agentProfilesTable.userId,
        agentId: agentProfilesTable.agentId,
        fullName: agentProfilesTable.fullName,
        city: agentProfilesTable.city,
        phoneE164: agentProfilesTable.phoneE164,
        status: agentProfilesTable.status,
        approvedAt: agentProfilesTable.approvedAt,
        email: usersTable.email,
      })
      .from(agentProfilesTable)
      .leftJoin(usersTable, eq(usersTable.id, agentProfilesTable.userId))
      .where(eq(agentProfilesTable.userId, app.userId));
    res.json({ profile: existing ?? null, alreadyApproved: true });
    return;
  }

  if (app.status !== 'pending' && app.status !== 'more_info_required') {
    res.status(409).json({ error: 'Application is not in a reviewable state' }); return;
  }

  // Check if a profile already exists for this user (safety net for duplicate submissions)
  const [existingProfile] = await db
    .select()
    .from(agentProfilesTable)
    .where(eq(agentProfilesTable.userId, app.userId));

  let profile;
  if (existingProfile) {
    // Profile already exists — reuse it, don't create a duplicate
    profile = existingProfile;
  } else {
    // Generate agent ID based on current profile count
    const [{ count }] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(agentProfilesTable);
    const agentId = nextAgentId(count);

    // Create agent profile — copy key fields from the application
    const [inserted] = await db.insert(agentProfilesTable).values({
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
    profile = inserted;
  }

  // Update application status + stage + user role (always safe to re-apply)
  await db.update(agentApplicationsTable)
    .set({ status: 'approved', applicationStage: 'active', reviewedBy: req.user!.id, reviewedAt: new Date() })
    .where(eq(agentApplicationsTable.id, appId));
  await db.update(usersTable).set({ role: 'agent' }).where(eq(usersTable.id, app.userId));

  // Fetch user details to include in the response for confirmation UI
  const [user] = await db
    .select({ email: usersTable.email, firstName: usersTable.firstName, lastName: usersTable.lastName })
    .from(usersTable)
    .where(eq(usersTable.id, app.userId));

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  if (!existingProfile) {
    await writeAuditLog(req.user!.id, 'agent_approved', 'agent', String(profile.id), { applicationId: appId }, { agentId: profile.agentId, profileId: profile.id }, undefined, ip);
  }

  // Send welcome email to the approved agent
  if (user?.email) {
    const agentName = profile.fullName || app.fullName || "Wakiilka";
    sendTrackedEmail({
      to: user.email,
      subject: `🎉 Codsigaaga la aqbalay — You're now a Dalbo iyo Faa'iido Agent!`,
      html: `<h2 style="margin:0 0 16px;font-size:18px">Ku soo dhawow Xaruntayada Wakiilada!</h2>
<p>Mahadsanid <strong>${agentName}</strong>,</p>
<p>Waanu ku faraxsanahay inaan ku oggolowno codsigaaga ah in aad noqoto wakiil Dalbo iyo Faa'iido. Hadda waxaad heli kartaa:</p>
<ul style="margin:12px 0;padding-left:20px;line-height:1.8">
  <li>Astaanta wakiilnimadaada: <strong>${profile.agentId}</strong></li>
  <li>Xafiiskaaga wakiilnimada: waxaad u geli kartaa Dashboard → Agent</li>
  <li>Haddaad su'aal qabtid nala xiriir WhatsApp: <a href="https://wa.me/252639231506">252639231506</a></li>
</ul>
<hr style="border:0;border-top:1px solid #eee;margin:20px 0">
<p style="font-size:13px;color:#555">Welcome to the Dalbo iyo Faa'iido agent network! Your agent ID is <strong>${profile.agentId}</strong>. Log in to your dashboard to get started.</p>`,
      context: 'agent_approved',
    }).catch(() => {});
  }

  res.status(201).json({
    profile: {
      ...profile,
      email: user?.email ?? null,
      mobileNumber: app.mobileNumber,
    },
  });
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

  // Notify applicant
  const [applicant] = await db.select({ email: usersTable.email, firstName: usersTable.firstName }).from(usersTable).where(eq(usersTable.id, app.userId));
  if (applicant?.email) {
    const name = applicant.firstName || app.fullName || "Applicant";
    sendTrackedEmail({
      to: applicant.email,
      subject: `Codsigaaga Wakiilnimada — Application Update`,
      html: `<p>Mahadsanid ${name},</p>
<p>Waxaan ku xasuusinayaa codsigaaga wakiilnimada Dalbo iyo Faa'iido. Nasiib darro, mar kasta ma diyaarin karin xilligan.${reason ? ` Sababta: ${reason}` : ""}</p>
<p>Waxaad mar labaad codsanaysaa marka xaaladaadu is beddesho. Mahadsanid xiisaynta!</p>
<hr style="border:0;border-top:1px solid #eee;margin:16px 0">
<p style="font-size:13px;color:#555">Thank you for your interest in becoming a Dalbo iyo Faa'iido agent. Unfortunately we are unable to proceed at this time.${reason ? ` Reason: ${reason}` : ""} You are welcome to reapply in the future.</p>`,
      context: 'agent_rejected',
    }).catch(() => {});
  }

  res.json({ ok: true });
});

// ── PATCH /agents/applications/my/respond — applicant submits additional info ──
// (mounted on main router as /agents/applications/my/respond)
router.patch('/agents/applications/my/respond', async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const [app] = await db
    .select()
    .from(agentApplicationsTable)
    .where(eq(agentApplicationsTable.userId, req.user.id))
    .limit(1);

  if (!app) { res.status(404).json({ error: 'No application found' }); return; }
  if (app.status !== 'more_info_required') {
    res.status(409).json({ error: 'Application is not in more_info_required state' });
    return;
  }

  const { response } = req.body as { response: string };
  if (!response?.trim()) { res.status(400).json({ error: 'Response text is required' }); return; }

  await db
    .update(agentApplicationsTable)
    .set({
      applicantResponse: response.trim(),
      status: 'pending',          // move back to pending so admin sees it
      applicationStage: 'under_review',
    })
    .where(eq(agentApplicationsTable.id, app.id));

  // Notify admin
  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    sendTrackedEmail({
      to: adminEmail,
      subject: `📝 Agent application response received — ${app.fullName}`,
      html: `<h2>Agent Application: Additional Info Submitted</h2>
<p><strong>${app.fullName}</strong> has responded to your request for more information.</p>
<blockquote style="border-left:3px solid #1e3a5f;padding:8px 12px;margin:12px 0;color:#374151;font-style:italic">${response.trim().replace(/\n/g, "<br>")}</blockquote>
<p><a href="https://dalboiyofaido.com/admin/agents/applications/${app.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Review Application →</a></p>`,
      context: 'agent_application_response',
    }).catch(() => {});
  }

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

// ── PATCH /admin/agents/:id/details ──────────────────────────────────────
// Admin can correct submitted agent profile details
router.patch('/admin/agents/:id/details', async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params['id'] ?? '', 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }

  const { fullName, city, territory, agentLocationType, countryCode, countryName, phoneE164, serviceAreas } = req.body as Record<string, unknown>;

  type ProfilePatch = {
    fullName?: string;
    city?: string | null;
    territory?: string | null;
    agentLocationType?: string;
    countryCode?: string | null;
    countryName?: string | null;
    phoneE164?: string | null;
    serviceAreas?: string[];
  };
  const patch: ProfilePatch = {};
  if (fullName !== undefined) patch.fullName = String(fullName);
  if (city !== undefined) patch.city = city ? String(city) : null;
  if (territory !== undefined) patch.territory = territory ? String(territory) : null;
  if (agentLocationType !== undefined) patch.agentLocationType = String(agentLocationType);
  if (countryCode !== undefined) patch.countryCode = countryCode ? String(countryCode) : null;
  if (countryName !== undefined) patch.countryName = countryName ? String(countryName) : null;
  if (phoneE164 !== undefined) patch.phoneE164 = phoneE164 ? String(phoneE164) : null;
  if (Array.isArray(serviceAreas)) patch.serviceAreas = serviceAreas as string[];

  if (Object.keys(patch).length === 0) { res.status(400).json({ error: 'No fields to update' }); return; }

  const [profile] = await db.update(agentProfilesTable)
    .set(patch)
    .where(eq(agentProfilesTable.id, id))
    .returning();
  if (!profile) { res.status(404).json({ error: 'Agent not found' }); return; }

  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? undefined;
  await writeAuditLog(req.user!.id, 'profile_edited', 'agent', String(id), null, patch, undefined, ip);

  res.json({ profile });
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

export default router;
