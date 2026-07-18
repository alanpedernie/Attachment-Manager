/**
 * Admin Product Management
 * Full CRUD for gallery products plus image management, feature/pin/hide/archive.
 * All routes require admin role.
 */
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  productsTable, productImagesTable, productViewsTable, productFavoritesTable,
} from "@workspace/db";
import { eq, and, desc, asc, ilike, inArray } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response, next: Function) {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// Slugify helper
function toSlug(name: string): string {
  return name.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

// Generate a slug for image-first products (no name provided)
function autoSlug(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6);
  return `product-${date}-${rand}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/products — list all (including hidden/archived)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/products", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { category, status, q, archived = "false", limit = "50", offset = "0" } = req.query as Record<string, string>;
  try {
    const conditions: any[] = [];
    if (archived === "false") conditions.push(eq(productsTable.isArchived, false));
    if (category) conditions.push(eq(productsTable.category, category));
    if (status)   conditions.push(eq(productsTable.status, status));
    if (q)        conditions.push(ilike(productsTable.name, `%${q}%`));

    const products = await db.select().from(productsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(productsTable.isPinned), asc(productsTable.displayOrder), desc(productsTable.createdAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Attach cover images
    if (products.length) {
      const ids = products.map(p => p.id);
      const covers = await db.select()
        .from(productImagesTable)
        .where(and(
          inArray(productImagesTable.productId, ids),
          eq(productImagesTable.isCover, true),
        ));
      const coverMap = new Map(covers.map(c => [c.productId, c.objectPath]));
      return res.json({ products: products.map(p => ({ ...p, coverImage: coverMap.get(p.id) ?? null })) });
    }
    res.json({ products });
  } catch (err) {
    console.error("Admin products list error:", err);
    res.status(500).json({ error: "Failed to load products" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/products/:id — single product with all images
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/products/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  try {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
    if (!product) return res.status(404).json({ error: "Not found" });

    const images = await db.select().from(productImagesTable)
      .where(eq(productImagesTable.productId, id))
      .orderBy(desc(productImagesTable.isCover), asc(productImagesTable.displayOrder));

    res.json({ product: { ...product, images } });
  } catch (err) {
    res.status(500).json({ error: "Failed to load product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/products — create product
// ─────────────────────────────────────────────────────────────────────────────
router.post("/admin/products", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const body = req.body;
  // name is now optional — image-first uploads don't require a name
  if (!body.category) {
    return res.status(400).json({ error: "category is required" });
  }
  try {
    // Generate unique slug: from name if provided, otherwise auto-generate
    let slug = body.name ? toSlug(body.name) : autoSlug();
    const [existing] = await db.select({ id: productsTable.id })
      .from(productsTable).where(eq(productsTable.slug, slug));
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const [product] = await db.insert(productsTable).values({
      slug,
      name: body.name ?? null,
      nameSo: body.nameSo ?? null,
      category: body.category,
      description: body.description ?? null,
      descriptionSo: body.descriptionSo ?? null,
      estimatedChinaPrice: body.estimatedChinaPrice ?? null,
      estimatedSomalilandPrice: body.estimatedSomalilandPrice ?? null,
      estimatedShippingWeight: body.estimatedShippingWeight ?? null,
      estimatedDeliveryDays: body.estimatedDeliveryDays ?? null,
      availableColors: body.availableColors ?? null,
      availableSizes: body.availableSizes ?? null,
      moq: body.moq ?? null,
      // Admin-only internal business fields
      supplierName: body.supplierName ?? null,
      supplierLink: body.supplierLink ?? null,
      supplierSku: body.supplierSku ?? null,
      supplierCost: body.supplierCost ?? null,
      actualShippingCost: body.actualShippingCost ?? null,
      platformProfit: body.platformProfit ?? null,
      agentCommission: body.agentCommission ?? null,
      shippingReserve: body.shippingReserve ?? null,
      internalNotes: body.internalNotes ?? null,
      status: body.status ?? "available",
      tags: body.tags ?? null,
      isFeatured: body.isFeatured ?? false,
      isPinned: body.isPinned ?? false,
      isHidden: body.isHidden ?? false,
      displayOrder: body.displayOrder ?? 0,
      createdBy: (req as any).user!.id,
    }).returning();

    res.status(201).json({ product });
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/products/:id — update product fields
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/admin/products/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const body = req.body;
  const allowed = [
    "name","nameSo","category","description","descriptionSo",
    "estimatedChinaPrice","estimatedSomalilandPrice","estimatedShippingWeight","estimatedDeliveryDays",
    "availableColors","availableSizes","moq",
    // Admin-only internal business fields
    "supplierName","supplierLink","supplierSku","supplierCost",
    "actualShippingCost","platformProfit","agentCommission","shippingReserve","internalNotes",
    "status","tags","isFeatured","isPinned","isHidden","isArchived","displayOrder",
  ];
  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const k of allowed) {
    if (k in body) updates[k] = body[k];
  }
  try {
    const [product] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
    if (!product) return res.status(404).json({ error: "Not found" });
    res.json({ product });
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/admin/products/:id — archive (soft delete)
// ─────────────────────────────────────────────────────────────────────────────
router.delete("/admin/products/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(productsTable).set({ isArchived: true, updatedAt: new Date() }).where(eq(productsTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to archive product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/products/:id/images — add image
// ─────────────────────────────────────────────────────────────────────────────
router.post("/admin/products/:id/images", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const productId = parseInt(req.params.id);
  const { objectPath, isCover, displayOrder } = req.body;
  if (!objectPath) return res.status(400).json({ error: "objectPath required" });
  try {
    // If setting as cover, clear previous cover
    if (isCover) {
      await db.update(productImagesTable).set({ isCover: false })
        .where(eq(productImagesTable.productId, productId));
    }
    const [image] = await db.insert(productImagesTable).values({
      productId, objectPath, isCover: isCover ?? false, displayOrder: displayOrder ?? 0,
    }).returning();
    res.status(201).json({ image });
  } catch (err) {
    res.status(500).json({ error: "Failed to add image" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/products/:id/images/:imgId — update image (set as cover, etc.)
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/admin/products/:id/images/:imgId", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const productId = parseInt(req.params.id);
  const imgId = parseInt(req.params.imgId);
  const { isCover } = req.body;
  try {
    if (isCover) {
      // Clear previous cover image for this product first
      await db.update(productImagesTable)
        .set({ isCover: false })
        .where(eq(productImagesTable.productId, productId));
    }
    const [image] = await db.update(productImagesTable)
      .set({ isCover: isCover ?? false })
      .where(and(
        eq(productImagesTable.id, imgId),
        eq(productImagesTable.productId, productId),
      ))
      .returning();
    if (!image) return res.status(404).json({ error: "Image not found" });
    res.json({ image });
  } catch (err) {
    console.error("Update image error:", err);
    res.status(500).json({ error: "Failed to update image" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/admin/products/:id/images/:imgId — remove image
// ─────────────────────────────────────────────────────────────────────────────
router.delete("/admin/products/:id/images/:imgId", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    await db.delete(productImagesTable)
      .where(and(
        eq(productImagesTable.id, parseInt(req.params.imgId)),
        eq(productImagesTable.productId, parseInt(req.params.id)),
      ));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete image" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/products/analytics — most viewed, favorited, etc.
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/products-analytics", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  try {
    const [byViews, byFavs, byQuotes] = await Promise.all([
      db.select({
        id: productsTable.id, name: productsTable.name, count: productsTable.viewCount,
      }).from(productsTable).orderBy(desc(productsTable.viewCount)).limit(10),
      db.select({
        id: productsTable.id, name: productsTable.name, count: productsTable.favoriteCount,
      }).from(productsTable).orderBy(desc(productsTable.favoriteCount)).limit(10),
      db.select({
        id: productsTable.id, name: productsTable.name, count: productsTable.quotationRequestCount,
      }).from(productsTable).orderBy(desc(productsTable.quotationRequestCount)).limit(10),
    ]);
    res.json({ mostViewed: byViews, mostFavorited: byFavs, mostRequested: byQuotes });
  } catch (err) {
    res.status(500).json({ error: "Failed to load analytics" });
  }
});

export default router;
