/**
 * Discounts, Coupons, Reward Points, Daily Check-In, and Reward Config API
 */
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  discountCodesTable, discountUsageTable,
  rewardPointsLedgerTable, dailyCheckinsTable, rewardConfigTable,
  productsTable, productFavoritesTable, productImagesTable, ordersTable,
} from "@workspace/db";
import { eq, and, desc, sql, ne, notInArray, inArray } from "drizzle-orm";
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

// ── Reward config helpers ────────────────────────────────────────────────────

const DEFAULT_CONFIG = {
  pointsPerOrderDollar: 10,
  discountThresholdPoints: 1000,
  discountPercent: 10,
  reducedShippingThresholdPoints: 500,
  freeShippingThresholdPoints: 2000,
  specialOffers: null as string | null,
};

async function getRewardConfig() {
  const [row] = await db.select().from(rewardConfigTable).limit(1);
  return row ?? DEFAULT_CONFIG;
}

// ════════════════════════════════════════════════════════════════════════════
// DISCOUNT CODES
// ════════════════════════════════════════════════════════════════════════════

// GET /api/admin/discount-codes
router.get("/admin/discount-codes", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const rows = await db.select().from(discountCodesTable)
      .orderBy(desc(discountCodesTable.createdAt))
      .limit(50);
    res.json({ codes: rows });
  } catch {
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
  } catch {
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
  } catch {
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
  } catch {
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
  } catch {
    res.status(500).json({ error: "Failed to load discount analytics" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// REWARD CONFIG
// ════════════════════════════════════════════════════════════════════════════

// GET /api/admin/rewards/config
router.get("/admin/rewards/config", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const config = await getRewardConfig();
    res.json({ config });
  } catch {
    res.status(500).json({ error: "Failed to load reward config" });
  }
});

// PUT /api/admin/rewards/config
router.put("/admin/rewards/config", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const {
    pointsPerOrderDollar,
    discountThresholdPoints,
    discountPercent,
    reducedShippingThresholdPoints,
    freeShippingThresholdPoints,
    specialOffers,
  } = req.body;

  const updates: Record<string, any> = { updatedAt: new Date(), updatedBy: (req as any).user!.id };
  if (typeof pointsPerOrderDollar === "number") updates.pointsPerOrderDollar = pointsPerOrderDollar;
  if (typeof discountThresholdPoints === "number") updates.discountThresholdPoints = discountThresholdPoints;
  if (typeof discountPercent === "number") updates.discountPercent = discountPercent;
  if (typeof reducedShippingThresholdPoints === "number") updates.reducedShippingThresholdPoints = reducedShippingThresholdPoints;
  if (typeof freeShippingThresholdPoints === "number") updates.freeShippingThresholdPoints = freeShippingThresholdPoints;
  if (specialOffers !== undefined) updates.specialOffers = typeof specialOffers === "string" ? specialOffers : JSON.stringify(specialOffers);

  try {
    const [existing] = await db.select({ id: rewardConfigTable.id }).from(rewardConfigTable).limit(1);
    let config;
    if (existing) {
      [config] = await db.update(rewardConfigTable).set(updates).where(eq(rewardConfigTable.id, existing.id)).returning();
    } else {
      [config] = await db.insert(rewardConfigTable).values({
        pointsPerOrderDollar: updates.pointsPerOrderDollar ?? DEFAULT_CONFIG.pointsPerOrderDollar,
        discountThresholdPoints: updates.discountThresholdPoints ?? DEFAULT_CONFIG.discountThresholdPoints,
        discountPercent: updates.discountPercent ?? DEFAULT_CONFIG.discountPercent,
        reducedShippingThresholdPoints: updates.reducedShippingThresholdPoints ?? DEFAULT_CONFIG.reducedShippingThresholdPoints,
        freeShippingThresholdPoints: updates.freeShippingThresholdPoints ?? DEFAULT_CONFIG.freeShippingThresholdPoints,
        specialOffers: updates.specialOffers ?? null,
        updatedBy: updates.updatedBy,
      }).returning();
    }
    res.json({ config });
  } catch (err) {
    console.error("Reward config update error:", err);
    res.status(500).json({ error: "Failed to update reward config" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// REWARD POINTS
// ════════════════════════════════════════════════════════════════════════════

// GET /api/rewards/me — balance, history, config, shipping status
router.get("/rewards/me", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  try {
    const [ledger, config] = await Promise.all([
      db.select().from(rewardPointsLedgerTable)
        .where(eq(rewardPointsLedgerTable.userId, userId))
        .orderBy(desc(rewardPointsLedgerTable.createdAt))
        .limit(50),
      getRewardConfig(),
    ]);

    const balance = ledger.reduce((sum, row) => sum + row.points, 0);
    const totalEarned = ledger.filter(r => r.points > 0).reduce((s, r) => s + r.points, 0);
    const totalSpent = ledger.filter(r => r.points < 0).reduce((s, r) => s + Math.abs(r.points), 0);
    const purchasePoints = ledger
      .filter(r => r.transactionType === "earned_purchase" && r.points > 0)
      .reduce((s, r) => s + r.points, 0);

    const discountProgress = {
      points: balance,
      threshold: config.discountThresholdPoints,
      percent: config.discountPercent,
      unlocked: balance >= config.discountThresholdPoints,
      progressPct: Math.min(100, Math.round((balance / config.discountThresholdPoints) * 100)),
    };

    const shippingStatus = {
      points: balance,
      reducedThreshold: config.reducedShippingThresholdPoints,
      freeThreshold: config.freeShippingThresholdPoints,
      hasReducedShipping: balance >= config.reducedShippingThresholdPoints,
      hasFreeShipping: balance >= config.freeShippingThresholdPoints,
    };

    let parsedOffers: any[] = [];
    try {
      parsedOffers = config.specialOffers ? JSON.parse(config.specialOffers) : [];
    } catch { /* ignore */ }

    res.json({
      balance,
      totalEarned,
      totalSpent,
      purchasePoints,
      recentTransactions: ledger.slice(0, 10),
      config: {
        pointsPerOrderDollar: config.pointsPerOrderDollar,
        discountThresholdPoints: config.discountThresholdPoints,
        discountPercent: config.discountPercent,
        reducedShippingThresholdPoints: config.reducedShippingThresholdPoints,
        freeShippingThresholdPoints: config.freeShippingThresholdPoints,
      },
      discountProgress,
      shippingStatus,
      specialOffers: parsedOffers,
    });
  } catch (err) {
    console.error("rewards/me error:", err);
    res.status(500).json({ error: "Failed to load reward points" });
  }
});

// GET /api/rewards/recommendations — personalized product suggestions
router.get("/rewards/recommendations", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  try {
    // Get customer's order categories from recent orders
    const recentOrders = await db
      .select({ productName: ordersTable.productName, customerNotes: ordersTable.customerNotes })
      .from(ordersTable)
      .where(eq(ordersTable.customerId, userId))
      .orderBy(desc(ordersTable.createdAt))
      .limit(10);

    // Get saved product IDs to exclude
    const savedRows = await db
      .select({ productId: productFavoritesTable.productId })
      .from(productFavoritesTable)
      .where(eq(productFavoritesTable.userId, userId));
    const savedIds = savedRows.map(r => r.productId);

    // Derive a keyword set from order product names
    const keywords = recentOrders
      .flatMap(o => [o.productName, o.customerNotes])
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 3)
      .slice(0, 20);

    // Fetch active products with their first image, preferring those that match keywords
    const products = await db
      .select({
        id: productsTable.id,
        slug: productsTable.slug,
        name: productsTable.name,
        nameSo: productsTable.nameSo,
        category: productsTable.category,
        price: productsTable.price,
        currency: productsTable.currency,
      })
      .from(productsTable)
      .where(
        and(
          eq(productsTable.isActive, true),
          savedIds.length > 0 ? notInArray(productsTable.id, savedIds) : sql`true`,
        )
      )
      .orderBy(desc(productsTable.createdAt))
      .limit(30);

    // Score products by keyword overlap with order history
    const scored = products.map(p => {
      const text = `${p.name} ${p.nameSo ?? ""} ${p.category ?? ""}`.toLowerCase();
      const score = keywords.filter(kw => text.includes(kw)).length;
      return { ...p, score };
    });

    // Sort: keyword matches first, then by recency (already ordered by createdAt)
    scored.sort((a, b) => b.score - a.score);

    // Attach first image for each product
    const topProducts = scored.slice(0, 6);
    const productIds = topProducts.map(p => p.id);
    const images = productIds.length > 0
      ? await db
          .select({ productId: productImagesTable.productId, objectPath: productImagesTable.objectPath, isMain: productImagesTable.isMain })
          .from(productImagesTable)
          .where(inArray(productImagesTable.productId, productIds))
          .orderBy(desc(productImagesTable.isMain))
      : [];

    const imageMap = new Map<number, string>();
    for (const img of images) {
      if (!imageMap.has(img.productId)) imageMap.set(img.productId, img.objectPath);
    }

    const results = topProducts.map(p => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      nameSo: p.nameSo,
      category: p.category,
      price: p.price,
      currency: p.currency,
      imageObjectPath: imageMap.get(p.id) ?? null,
    }));

    res.json({ recommendations: results, basedOn: recentOrders.length > 0 ? "order_history" : "popular" });
  } catch (err) {
    console.error("recommendations error:", err);
    res.status(500).json({ error: "Failed to load recommendations" });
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
  } catch {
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
  } catch {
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

    const currentStreak = todayCheckin ? todayCheckin.streakDay : (ystCheckin?.streakDay ?? 0);
    const nextDay = currentStreak >= 7 ? 1 : currentStreak + 1;
    const nextPoints = pointsForDay(nextDay);

    res.json({
      checkedInToday: !!todayCheckin,
      todayCheckin: todayCheckin ?? null,
      streakDay: currentStreak,       // alias used by the rewards page
      currentStreak,
      nextDayInStreak: nextDay,
      nextDayPoints: nextPoints,
      schedule: [
        { day: 1, points: 5 }, { day: 2, points: 5 },
        { day: 3, points: 10 }, { day: 4, points: 10 },
        { day: 5, points: 15 }, { day: 6, points: 20 },
        { day: 7, points: 50, bonus: true },
      ],
    });
  } catch {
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
      ? (ystCheckin.streakDay >= 7 ? 1 : ystCheckin.streakDay + 1)
      : 1;

    const pointsEarned = pointsForDay(streakDay);

    const [checkin] = await db.insert(dailyCheckinsTable).values({
      userId, checkinDate: today, pointsEarned, streakDay,
    }).returning();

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

// ── Exported helper: credit purchase points when an order is delivered ───────
export async function creditPurchasePoints(orderId: number, customerId: string, finalPrice: string | null | undefined) {
  try {
    const config = await getRewardConfig();
    const amount = parseFloat(finalPrice ?? "0") || 0;
    const points = Math.max(1, Math.round(amount * config.pointsPerOrderDollar));

    // Idempotency: don't double-credit the same order
    const [existing] = await db
      .select({ id: rewardPointsLedgerTable.id })
      .from(rewardPointsLedgerTable)
      .where(and(
        eq(rewardPointsLedgerTable.userId, customerId),
        eq(rewardPointsLedgerTable.referenceType, "order"),
        eq(rewardPointsLedgerTable.referenceId, String(orderId)),
        eq(rewardPointsLedgerTable.transactionType, "earned_purchase"),
      ))
      .limit(1);
    if (existing) return; // already credited

    await db.insert(rewardPointsLedgerTable).values({
      userId: customerId,
      points,
      transactionType: "earned_purchase",
      referenceId: String(orderId),
      referenceType: "order",
      description: `Order #${String(orderId).padStart(5, "0")} delivered — +${points} pts`,
    });
  } catch (err) {
    console.error("creditPurchasePoints error:", err);
    // Non-fatal — never throw
  }
}
