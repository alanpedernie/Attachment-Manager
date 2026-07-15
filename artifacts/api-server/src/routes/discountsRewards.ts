/**
 * Discounts, Coupons, Reward Points, and Daily Check-In API
 */
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  discountCodesTable, discountUsageTable,
  rewardPointsLedgerTable, dailyCheckinsTable,
} from "@workspace/db";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response, next: Function) {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// Daily check-in points schedule: day 1-2=5, 3-4=10, 5=15, 6=20, 7=50
function pointsForDay(day: number): number {
  if (day <= 2) return 5;
  if (day <= 4) return 10;
  if (day === 5) return 15;
  if (day === 6) return 20;
  return 50;
}

// ════════════════════════════════════════════════════════════════════════════
// DISCOUNT CODES
// ════════════════════════════════════════════════════════════════════════════

// GET /api/admin/discount-codes
router.get("/admin/discount-codes", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { type, active, q, limit = "50", offset = "0" } = req.query as Record<string, string>;
  try {
    const rows = await db.select().from(discountCodesTable)
      .orderBy(desc(discountCodesTable.createdAt))
      .limit(parseInt(limit)).offset(parseInt(offset));
    res.json({ codes: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load discount codes" });
  }
});

// POST /api/admin/discount-codes
router.post("/admin/discount-codes", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { code, name, discountType, discountValue, scope, promotionType, ...rest } = req.body;
  if (!code || !name || !discountType || !discountValue) {
    return res.status(400).json({ error: "code, name, discountType, discountValue required" });
  }
  try {
    const [existing] = await db.select({ id: discountCodesTable.id })
      .from(discountCodesTable).where(eq(discountCodesTable.code, code.toUpperCase()));
    if (existing) return res.status(409).json({ error: "Coupon code already exists" });

    const [row] = await db.insert(discountCodesTable).values({
      code: code.toUpperCase(),
      name,
      discountType,
      discountValue: String(discountValue),
      scope: scope ?? "entire_order",
      promotionType: promotionType ?? "general",
      applicableCategories: rest.applicableCategories ?? null,
      applicableProductIds: rest.applicableProductIds ?? null,
      minOrderAmount: rest.minOrderAmount ? String(rest.minOrderAmount) : null,
      maxUses: rest.maxUses ?? null,
      isActive: rest.isActive ?? true,
      startDate: rest.startDate ? new Date(rest.startDate) : null,
      endDate: rest.endDate ? new Date(rest.endDate) : null,
      createdBy: (req as any).user!.id,
    }).returning();
    res.status(201).json({ code: row });
  } catch (err) {
    console.error("Create discount code error:", err);
    res.status(500).json({ error: "Failed to create discount code" });
  }
});

// PATCH /api/admin/discount-codes/:id
router.patch("/admin/discount-codes/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const allowed = ["name","discountType","discountValue","scope","applicableCategories","applicableProductIds",
    "minOrderAmount","maxUses","isActive","startDate","endDate","promotionType"];
  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const k of allowed) {
    if (k in req.body) {
      updates[k] = (k === "startDate" || k === "endDate") && req.body[k]
        ? new Date(req.body[k]) : req.body[k];
    }
  }
  try {
    const [row] = await db.update(discountCodesTable).set(updates)
      .where(eq(discountCodesTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json({ code: row });
  } catch (err) {
    res.status(500).json({ error: "Failed to update discount code" });
  }
});

// DELETE /api/admin/discount-codes/:id — deactivate
router.delete("/admin/discount-codes/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(discountCodesTable).set({ isActive: false, updatedAt: new Date() })
      .where(eq(discountCodesTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to deactivate code" });
  }
});

// POST /api/discounts/validate — public: check if coupon is valid
router.post("/discounts/validate", async (req: Request, res: Response) => {
  const { code, orderTotal } = req.body;
  if (!code) return res.status(400).json({ error: "code required" });
  try {
    const [discount] = await db.select().from(discountCodesTable)
      .where(eq(discountCodesTable.code, code.toUpperCase()));

    if (!discount || !discount.isActive) {
      return res.status(404).json({ valid: false, error: "Coupon code not found or inactive" });
    }
    const now = new Date();
    if (discount.startDate && new Date(discount.startDate) > now) {
      return res.json({ valid: false, error: "This coupon is not active yet" });
    }
    if (discount.endDate && new Date(discount.endDate) < now) {
      return res.json({ valid: false, error: "This coupon has expired" });
    }
    if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
      return res.json({ valid: false, error: "This coupon has reached its usage limit" });
    }
    if (discount.minOrderAmount && orderTotal < parseFloat(discount.minOrderAmount)) {
      return res.json({ valid: false, error: `Minimum order $${discount.minOrderAmount} required` });
    }

    const saving = discount.discountType === "percentage"
      ? orderTotal * parseFloat(discount.discountValue) / 100
      : parseFloat(discount.discountValue);

    res.json({
      valid: true,
      discount: {
        id: discount.id,
        code: discount.code,
        name: discount.name,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
        scope: discount.scope,
        applicableCategories: discount.applicableCategories,
        estimatedSaving: saving.toFixed(2),
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to validate coupon" });
  }
});

// GET /api/admin/discount-analytics
router.get("/admin/discount-analytics", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const usage = await db.select({
      codeId: discountUsageTable.discountCodeId,
      totalUses: sql<number>`COUNT(*)`,
      totalSaved: sql<string>`SUM(${discountUsageTable.amountSaved})`,
    })
    .from(discountUsageTable)
    .groupBy(discountUsageTable.discountCodeId)
    .orderBy(desc(sql`COUNT(*)`))
    .limit(20);

    res.json({ usage });
  } catch (err) {
    res.status(500).json({ error: "Failed to load discount analytics" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// REWARD POINTS
// ════════════════════════════════════════════════════════════════════════════

// GET /api/rewards/me — my balance + recent history
router.get("/rewards/me", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  try {
    const ledger = await db.select().from(rewardPointsLedgerTable)
      .where(eq(rewardPointsLedgerTable.userId, userId))
      .orderBy(desc(rewardPointsLedgerTable.createdAt))
      .limit(50);

    const balance = ledger.reduce((sum, row) => sum + row.points, 0);
    res.json({ balance, history: ledger });
  } catch (err) {
    res.status(500).json({ error: "Failed to load reward points" });
  }
});

// GET /api/admin/rewards — all users' reward stats
router.get("/admin/rewards", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const stats = await db.select({
      userId: rewardPointsLedgerTable.userId,
      totalEarned: sql<number>`SUM(CASE WHEN ${rewardPointsLedgerTable.points} > 0 THEN ${rewardPointsLedgerTable.points} ELSE 0 END)`,
      totalRedeemed: sql<number>`SUM(CASE WHEN ${rewardPointsLedgerTable.points} < 0 THEN ABS(${rewardPointsLedgerTable.points}) ELSE 0 END)`,
      balance: sql<number>`SUM(${rewardPointsLedgerTable.points})`,
    })
    .from(rewardPointsLedgerTable)
    .groupBy(rewardPointsLedgerTable.userId)
    .orderBy(desc(sql`SUM(${rewardPointsLedgerTable.points})`))
    .limit(100);

    const totalPointsInCirculation = stats.reduce((s, r) => s + (r.balance > 0 ? r.balance : 0), 0);
    res.json({ stats, totalPointsInCirculation });
  } catch (err) {
    res.status(500).json({ error: "Failed to load rewards stats" });
  }
});

// POST /api/admin/rewards/award — manually award points (campaigns, corrections)
router.post("/admin/rewards/award", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { userId, points, transactionType, description, referenceId, referenceType } = req.body;
  if (!userId || !points || !transactionType) {
    return res.status(400).json({ error: "userId, points, transactionType required" });
  }
  try {
    const [entry] = await db.insert(rewardPointsLedgerTable).values({
      userId, points, transactionType, description, referenceId, referenceType,
    }).returning();
    res.status(201).json({ entry });
  } catch (err) {
    res.status(500).json({ error: "Failed to award points" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// DAILY CHECK-IN
// ════════════════════════════════════════════════════════════════════════════

// GET /api/checkin/status — has the user checked in today?
router.get("/checkin/status", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  try {
    const [todayCheckin] = await db.select().from(dailyCheckinsTable)
      .where(and(
        eq(dailyCheckinsTable.userId, userId),
        eq(dailyCheckinsTable.checkinDate, today),
      ));

    // Find yesterday's check-in to determine streak
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const [ystCheckin] = await db.select().from(dailyCheckinsTable)
      .where(and(
        eq(dailyCheckinsTable.userId, userId),
        eq(dailyCheckinsTable.checkinDate, yesterday),
      ));

    const currentStreak = ystCheckin ? ystCheckin.streakDay : 0;
    const nextDay = currentStreak >= 7 ? 1 : currentStreak + 1;
    const nextPoints = pointsForDay(nextDay);

    const totalPoints = (await db.select({ b: sql<number>`SUM(${rewardPointsLedgerTable.points})` })
      .from(rewardPointsLedgerTable).where(eq(rewardPointsLedgerTable.userId, userId)))[0]?.b ?? 0;

    res.json({
      checkedInToday: !!todayCheckin,
      todayCheckin: todayCheckin ?? null,
      currentStreak: todayCheckin ? todayCheckin.streakDay : currentStreak,
      nextDayInStreak: nextDay,
      nextDayPoints: nextPoints,
      totalPoints,
      schedule: [
        { day: 1, points: 5 }, { day: 2, points: 5 },
        { day: 3, points: 10 }, { day: 4, points: 10 },
        { day: 5, points: 15 }, { day: 6, points: 20 },
        { day: 7, points: 50, bonus: true },
      ],
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load check-in status" });
  }
});

// POST /api/checkin — perform daily check-in (idempotent)
router.post("/checkin", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  const today = new Date().toISOString().slice(0, 10);
  try {
    // Idempotency: already checked in today?
    const [existing] = await db.select().from(dailyCheckinsTable)
      .where(and(eq(dailyCheckinsTable.userId, userId), eq(dailyCheckinsTable.checkinDate, today)));
    if (existing) {
      return res.json({ ok: true, alreadyCheckedIn: true, checkin: existing });
    }

    // Calculate streak
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const [ystCheckin] = await db.select().from(dailyCheckinsTable)
      .where(and(eq(dailyCheckinsTable.userId, userId), eq(dailyCheckinsTable.checkinDate, yesterday)));

    const streakDay = ystCheckin
      ? (ystCheckin.streakDay >= 7 ? 1 : ystCheckin.streakDay + 1)  // reset after day 7
      : 1; // start fresh

    const pointsEarned = pointsForDay(streakDay);

    const [checkin] = await db.insert(dailyCheckinsTable).values({
      userId, checkinDate: today, pointsEarned, streakDay,
    }).returning();

    // Add to rewards ledger
    await db.insert(rewardPointsLedgerTable).values({
      userId,
      points: pointsEarned,
      transactionType: "earned_login",
      referenceId: String(checkin.id),
      referenceType: "daily_checkin",
      description: `Day ${streakDay} check-in — ${streakDay === 7 ? "Week bonus! " : ""}+${pointsEarned} points`,
    });

    res.json({ ok: true, alreadyCheckedIn: false, checkin, pointsEarned, streakDay });
  } catch (err) {
    console.error("Check-in error:", err);
    res.status(500).json({ error: "Failed to record check-in" });
  }
});

export default router;
