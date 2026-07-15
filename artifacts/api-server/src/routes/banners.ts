/**
 * Promo Banners API
 * Public GET for active banners, Admin CRUD.
 */
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { promoBannersTable } from "@workspace/db";
import { eq, and, asc, or, isNull, gte, lte, sql } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response, next: Function) {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// GET /api/banners — public: currently active banners
router.get("/banners", async (req: Request, res: Response) => {
  const now = new Date();
  try {
    const banners = await db.select({
      id: promoBannersTable.id,
      title: promoBannersTable.title,
      titleSo: promoBannersTable.titleSo,
      subtitle: promoBannersTable.subtitle,
      subtitleSo: promoBannersTable.subtitleSo,
      emoji: promoBannersTable.emoji,
      badgeColor: promoBannersTable.badgeColor,
      ctaText: promoBannersTable.ctaText,
      ctaUrl: promoBannersTable.ctaUrl,
      displayOrder: promoBannersTable.displayOrder,
    })
    .from(promoBannersTable)
    .where(and(
      eq(promoBannersTable.isActive, true),
      or(isNull(promoBannersTable.startDate), lte(promoBannersTable.startDate, now)),
      or(isNull(promoBannersTable.endDate), gte(promoBannersTable.endDate, now)),
    ))
    .orderBy(asc(promoBannersTable.displayOrder));

    res.json({ banners });
  } catch (err) {
    res.status(500).json({ error: "Failed to load banners" });
  }
});

// GET /api/admin/banners — all banners
router.get("/admin/banners", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const banners = await db.select().from(promoBannersTable)
      .orderBy(asc(promoBannersTable.displayOrder));
    res.json({ banners });
  } catch (err) {
    res.status(500).json({ error: "Failed to load banners" });
  }
});

// POST /api/admin/banners
router.post("/admin/banners", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { title, emoji, badgeColor, ...rest } = req.body;
  if (!title) return res.status(400).json({ error: "title required" });
  try {
    const [banner] = await db.insert(promoBannersTable).values({
      title,
      titleSo: rest.titleSo ?? null,
      subtitle: rest.subtitle ?? null,
      subtitleSo: rest.subtitleSo ?? null,
      emoji: emoji ?? null,
      badgeColor: badgeColor ?? "#FF6B35",
      ctaText: rest.ctaText ?? null,
      ctaUrl: rest.ctaUrl ?? null,
      isActive: rest.isActive ?? true,
      startDate: rest.startDate ? new Date(rest.startDate) : null,
      endDate: rest.endDate ? new Date(rest.endDate) : null,
      displayOrder: rest.displayOrder ?? 0,
      createdBy: (req as any).user!.id,
    }).returning();
    res.status(201).json({ banner });
  } catch (err) {
    res.status(500).json({ error: "Failed to create banner" });
  }
});

// PATCH /api/admin/banners/:id
router.patch("/admin/banners/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const allowed = ["title","titleSo","subtitle","subtitleSo","emoji","badgeColor","ctaText","ctaUrl","isActive","startDate","endDate","displayOrder"];
  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const k of allowed) {
    if (k in req.body) {
      updates[k] = (k === "startDate" || k === "endDate") && req.body[k] ? new Date(req.body[k]) : req.body[k];
    }
  }
  try {
    const [banner] = await db.update(promoBannersTable).set(updates)
      .where(eq(promoBannersTable.id, id)).returning();
    if (!banner) return res.status(404).json({ error: "Not found" });
    res.json({ banner });
  } catch (err) {
    res.status(500).json({ error: "Failed to update banner" });
  }
});

// DELETE /api/admin/banners/:id — soft deactivate
router.delete("/admin/banners/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(promoBannersTable).set({ isActive: false, updatedAt: new Date() })
      .where(eq(promoBannersTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to deactivate banner" });
  }
});

export default router;
