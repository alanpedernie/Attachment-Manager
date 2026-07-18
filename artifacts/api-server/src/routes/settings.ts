import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { paymentSettingsTable } from "@workspace/db";
import {
  UpdatePaymentSettingsBody,
} from "@workspace/api-zod";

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

export default router;
