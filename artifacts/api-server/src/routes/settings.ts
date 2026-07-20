import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db } from "@workspace/db";
import { paymentSettingsTable, whatsappContactsTable } from "@workspace/db";
import {
  UpdatePaymentSettingsBody,
} from "@workspace/api-zod";
import { sendTrackedEmail } from '../lib/send-tracked-email.js';

const router: IRouter = Router();

// Ensure a settings row exists (id=1) — called lazily before any read/write
async function ensureSettingsRow() {
  const [existing] = await db.select().from(paymentSettingsTable).where(eq(paymentSettingsTable.id, 1));
  if (!existing) {
    await db.insert(paymentSettingsTable).values({
      id: 1,
      privateZaadEnabled: true,
      privateZaadName: "Cabdirisaaq Maxamed Caadur",
      privateZaadNumber: "3842995",
      privateZaadUsdCode: "*880*3842995#",
    } as any);
  }
}

// Coerce numeric strings from DB back to numbers
function coerceSettings(row: any) {
  return {
    ...row,
    usdToSlsRate: row.usdToSlsRate != null ? Number(row.usdToSlsRate) : null,
    exchangeFee: row.exchangeFee != null ? Number(row.exchangeFee) : null,
  };
}

// GET /settings/payment — public (customer-facing, only enabled methods + rate)
router.get("/settings/payment", async (req, res): Promise<void> => {
  await ensureSettingsRow();
  const [row] = await db.select().from(paymentSettingsTable).where(eq(paymentSettingsTable.id, 1));
  const s = coerceSettings(row);

  // Return only what the customer needs — no recipient name/number from server
  // (they are shown in the UI via admin config but not sensitive enough to hide)
  res.json({
    privateZaad: {
      enabled: s.privateZaadEnabled,
      name: s.privateZaadName,
      number: s.privateZaadNumber,
      usdCode: s.privateZaadUsdCode,
      slsCode: s.privateZaadSlsCode,
    },
    businessZaad: {
      enabled: s.businessZaadEnabled,
      name: s.businessZaadName,
      number: s.businessZaadNumber,
      usdCode: s.businessZaadUsdCode,
      slsCode: s.businessZaadSlsCode,
    },
    whatsappNumber: s.whatsappNumber ?? "252633873279",
    usdToSlsRate: s.usdToSlsRate,
    exchangeFee: s.exchangeFee,
    roundingRule: s.roundingRule,
    instructionsEn: s.instructionsEn,
    instructionsSo: s.instructionsSo,
  });
});

// GET /admin/settings/payment — admin only
router.get("/admin/settings/payment", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (req.user.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

  await ensureSettingsRow();
  const [row] = await db.select().from(paymentSettingsTable).where(eq(paymentSettingsTable.id, 1));
  res.json(coerceSettings(row));
});

// PUT /admin/settings/payment — admin only
router.put("/admin/settings/payment", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (req.user.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = UpdatePaymentSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await ensureSettingsRow();

  const prev = await db.select().from(paymentSettingsTable).where(eq(paymentSettingsTable.id, 1));
  const prevRate = prev[0]?.usdToSlsRate;

  const updateData: Record<string, unknown> = { updatedBy: req.user.id };

  if (parsed.data.privateZaadEnabled !== undefined) updateData.privateZaadEnabled = parsed.data.privateZaadEnabled;
  if (parsed.data.privateZaadName !== undefined) updateData.privateZaadName = parsed.data.privateZaadName;
  if (parsed.data.privateZaadNumber !== undefined) updateData.privateZaadNumber = parsed.data.privateZaadNumber;
  if (parsed.data.privateZaadUsdCode !== undefined) updateData.privateZaadUsdCode = parsed.data.privateZaadUsdCode;
  if (parsed.data.privateZaadSlsCode !== undefined) updateData.privateZaadSlsCode = parsed.data.privateZaadSlsCode;
  if (parsed.data.businessZaadEnabled !== undefined) updateData.businessZaadEnabled = parsed.data.businessZaadEnabled;
  if (parsed.data.businessZaadName !== undefined) updateData.businessZaadName = parsed.data.businessZaadName;
  if (parsed.data.businessZaadNumber !== undefined) updateData.businessZaadNumber = parsed.data.businessZaadNumber;
  if (parsed.data.businessZaadUsdCode !== undefined) updateData.businessZaadUsdCode = parsed.data.businessZaadUsdCode;
  if (parsed.data.businessZaadSlsCode !== undefined) updateData.businessZaadSlsCode = parsed.data.businessZaadSlsCode;
  if (parsed.data.usdToSlsRate !== undefined) {
    updateData.usdToSlsRate = parsed.data.usdToSlsRate != null ? String(parsed.data.usdToSlsRate) : null;
    // Log rate change
    if (prevRate !== updateData.usdToSlsRate) {
      console.log(`[payment-settings] exchange rate updated: ${prevRate} → ${updateData.usdToSlsRate} by admin=${req.user.id} at=${new Date().toISOString()}`);
      updateData.rateUpdatedAt = new Date();
    }
  }
  if (parsed.data.exchangeFee !== undefined) {
    updateData.exchangeFee = parsed.data.exchangeFee != null ? String(parsed.data.exchangeFee) : null;
  }
  if (parsed.data.roundingRule !== undefined) updateData.roundingRule = parsed.data.roundingRule;
  if (parsed.data.whatsappNumber !== undefined) updateData.whatsappNumber = parsed.data.whatsappNumber;
  if (parsed.data.instructionsEn !== undefined) updateData.instructionsEn = parsed.data.instructionsEn;
  if (parsed.data.instructionsSo !== undefined) updateData.instructionsSo = parsed.data.instructionsSo;

  console.log(`[payment-settings] admin=${req.user.id} updated payment settings: ${JSON.stringify(Object.keys(updateData))}`);

  const [updated] = await db
    .update(paymentSettingsTable)
    .set(updateData)
    .where(eq(paymentSettingsTable.id, 1))
    .returning();

  res.json(coerceSettings(updated));
});

// ── WhatsApp Contacts ────────────────────────────────────────────────────────

// GET /settings/whatsapp-contacts — public: returns all enabled contacts
router.get("/settings/whatsapp-contacts", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(whatsappContactsTable)
    .orderBy(asc(whatsappContactsTable.sortOrder));
  res.json(rows.filter((r) => r.enabled));
});

// GET /admin/settings/whatsapp-contacts — admin: returns all contacts including disabled
router.get("/admin/settings/whatsapp-contacts", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (req.user.role !== "admin" && req.user.role !== "staff") { res.status(403).json({ error: "Forbidden" }); return; }
  const rows = await db
    .select()
    .from(whatsappContactsTable)
    .orderBy(asc(whatsappContactsTable.sortOrder));
  res.json(rows);
});

// PUT /admin/settings/whatsapp-contacts/:id — admin: update a single contact
router.put("/admin/settings/whatsapp-contacts/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (req.user.role !== "admin" && req.user.role !== "staff") { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { nameSo, nameEn, number, enabled, isDefault, region, sortOrder } = req.body;
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (nameSo    !== undefined) patch.nameSo    = String(nameSo).trim();
  if (nameEn    !== undefined) patch.nameEn    = String(nameEn).trim();
  if (number    !== undefined) patch.number    = String(number).replace(/\D/g, "");
  if (enabled   !== undefined) patch.enabled   = !!enabled;
  if (isDefault !== undefined) patch.isDefault = !!isDefault;
  if (region    !== undefined) patch.region    = region;
  if (sortOrder !== undefined) patch.sortOrder = Number(sortOrder);

  const [updated] = await db
    .update(whatsappContactsTable)
    .set(patch)
    .where(eq(whatsappContactsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Contact not found" }); return; }
  res.json(updated);
});

// ─── POST /contact — Contact form submission ──────────────────────────────────
router.post("/contact", async (req, res): Promise<void> => {
  const { name, email, phone, subject, message } = req.body as {
    name?: string; email?: string; phone?: string; subject?: string; message?: string;
  };

  if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
    res.status(400).json({ error: "Name, email, subject, and message are required." });
    return;
  }

  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    const waDigits = phone?.replace(/\D/g, '') ?? '';
    await sendTrackedEmail({
      to: adminEmail,
      subject: `📬 Contact Form: ${subject} — ${name.trim()}`,
      html: `<h2>Contact Form Submission</h2>
<table cellpadding="6" style="border-collapse:collapse;width:100%;max-width:480px">
  <tr><td style="color:#666;width:140px">Name</td><td><strong>${name.trim()}</strong></td></tr>
  <tr><td style="color:#666">Email</td><td><a href="mailto:${email.trim()}">${email.trim()}</a></td></tr>
  ${phone?.trim() ? `<tr><td style="color:#666">Phone / WhatsApp</td><td>${phone.trim()}${waDigits ? ` &nbsp;<a href="https://wa.me/${waDigits}">WhatsApp ↗</a>` : ''}</td></tr>` : ''}
  <tr><td style="color:#666">Subject</td><td>${subject.trim()}</td></tr>
</table>
<div style="margin-top:12px;padding:12px 14px;background:#f8f8f8;border-left:3px solid #ddd;border-radius:4px;color:#333;line-height:1.6">
  ${message.trim().replace(/\n/g, '<br>')}
</div>
<p style="margin-top:16px"><a href="mailto:${email.trim()}?subject=Re: ${encodeURIComponent(subject.trim())}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Reply to ${name.trim()} →</a></p>`,
      context: 'contact_form',
    });
  }

  res.json({ ok: true });
});

export default router;
