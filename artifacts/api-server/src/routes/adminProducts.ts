/**
 * Admin Product Management
 * Full CRUD for gallery products plus image management, feature/pin/hide/archive.
 * All routes require admin role.
 */
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  productsTable, productImagesTable, productViewsTable, productFavoritesTable,
  productCategoriesTable,
} from "@workspace/db";
import { eq, and, desc, asc, ilike, inArray, sql } from "drizzle-orm";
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

// Attach categories (from product_categories) to a list of product IDs.
// Returns a map: productId → { slug, isPrimary }[]
async function fetchCategoryMap(productIds: number[]): Promise<Map<number, { slug: string; isPrimary: boolean }[]>> {
  if (!productIds.length) return new Map();
  const rows = await db
    .select()
    .from(productCategoriesTable)
    .where(inArray(productCategoriesTable.productId, productIds));
  const map = new Map<number, { slug: string; isPrimary: boolean }[]>();
  for (const row of rows) {
    const existing = map.get(row.productId) ?? [];
    existing.push({ slug: row.categorySlug, isPrimary: row.isPrimary });
    map.set(row.productId, existing);
  }
  return map;
}

// Update category assignments for a product.
// Deletes existing rows and re-inserts the new set.
async function syncCategories(productId: number, categories: string[], primaryCategory: string) {
  if (!categories.length) return;
  // Ensure primary is in the list
  const primary = categories.includes(primaryCategory) ? primaryCategory : categories[0];
  await db.delete(productCategoriesTable).where(eq(productCategoriesTable.productId, productId));
  await db.insert(productCategoriesTable).values(
    categories.map(slug => ({ productId, categorySlug: slug, isPrimary: slug === primary }))
  );
  // Keep products.category in sync with primary for backward compat
  await db.update(productsTable)
    .set({ category: primary })
    .where(eq(productsTable.id, productId));
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/products — list all (including hidden/archived)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/products", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const { category, status, q, archived = "false", limit = "50", offset = "0" } = req.query as Record<string, string>;
  try {
    const conditions: any[] = [];
    if (archived === "false") conditions.push(eq(productsTable.isArchived, false));
    if (status) conditions.push(eq(productsTable.status, status));
    if (q) conditions.push(ilike(productsTable.name, `%${q}%`));

    // Category filter: use product_categories join table
    if (category && category !== "all") {
      if (category === "new_arrivals") {
        // new_arrivals: auto-timestamp check OR manual assignment
        const manualIds = await db
          .select({ productId: productCategoriesTable.productId })
          .from(productCategoriesTable)
          .where(eq(productCategoriesTable.categorySlug, "new_arrivals"));
        const manualSet = manualIds.map(r => r.productId);
        if (manualSet.length > 0) {
          conditions.push(
            sql`(${productsTable.newArrivalsUntil} IS NOT NULL AND ${productsTable.newArrivalsUntil} > NOW()) OR ${productsTable.id} IN (${sql.join(manualSet.map(id => sql`${id}`), sql`, `)})`
          );
        } else {
          conditions.push(sql`${productsTable.newArrivalsUntil} IS NOT NULL AND ${productsTable.newArrivalsUntil} > NOW()`);
        }
      } else {
        const catRows = await db
          .select({ productId: productCategoriesTable.productId })
          .from(productCategoriesTable)
          .where(eq(productCategoriesTable.categorySlug, category));
        if (catRows.length > 0) {
          conditions.push(inArray(productsTable.id, catRows.map(r => r.productId)));
        } else {
          // No products in this category
          return res.json({ products: [] });
        }
      }
    }

    const products = await db.select().from(productsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(productsTable.isPinned), asc(productsTable.displayOrder), desc(productsTable.createdAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    if (!products.length) return res.json({ products: [] });

    // Attach cover images and categories in parallel
    const ids = products.map(p => p.id);
    const [covers, categoryMap] = await Promise.all([
      db.select()
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, ids), eq(productImagesTable.isCover, true))),
      fetchCategoryMap(ids),
    ]);
    const coverMap = new Map(covers.map(c => [c.productId, c.objectPath]));

    res.json({
      products: products.map(p => ({
        ...p,
        coverImage: coverMap.get(p.id) ?? null,
        categories: categoryMap.get(p.id) ?? [],
      })),
    });
  } catch (err) {
    console.error("Admin products list error:", err);
    res.status(500).json({ error: "Failed to load products" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/products/:id — single product with all images + categories
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/products/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  try {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
    if (!product) return res.status(404).json({ error: "Not found" });

    const [images, categoryRows] = await Promise.all([
      db.select().from(productImagesTable)
        .where(eq(productImagesTable.productId, id))
        .orderBy(desc(productImagesTable.isCover), asc(productImagesTable.displayOrder)),
      db.select().from(productCategoriesTable)
        .where(eq(productCategoriesTable.productId, id)),
    ]);

    res.json({
      product: {
        ...product,
        images,
        categories: categoryRows.map(r => ({ slug: r.categorySlug, isPrimary: r.isPrimary })),
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/products — create product
//
// Accepts:
//   categories: string[]   — array of category slugs (replaces single 'category')
//   primaryCategory: string — which of the categories is primary (optional, defaults to first)
//
// name, description, price are all optional (image-first publishing).
// ─────────────────────────────────────────────────────────────────────────────
router.post("/admin/products", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const body = req.body;

  // Resolve categories: accept new array format or legacy single string
  const categories: string[] = Array.isArray(body.categories)
    ? body.categories
    : body.category ? [body.category] : [];
  const primaryCategory: string = body.primaryCategory
    || (categories.length > 0 ? categories[0] : "");

  try {
    // Generate unique slug
    let slug = body.name ? toSlug(body.name) : autoSlug();
    const [existing] = await db.select({ id: productsTable.id })
      .from(productsTable).where(eq(productsTable.slug, slug));
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    // Set new_arrivals_until = now + 30 days for all new products
    const newArrivalsUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const [product] = await db.insert(productsTable).values({
      slug,
      name: body.name ?? null,
      nameSo: body.nameSo ?? null,
      category: primaryCategory || null,
      newArrivalsUntil,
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
      showOnHomepage: body.showOnHomepage ?? false,
      homepageSection: body.homepageSection ?? null,
      createdBy: (req as any).user!.id,
    } as any).returning();

    // Insert category assignments
    if (categories.length > 0) {
      const primary = categories.includes(primaryCategory) ? primaryCategory : categories[0];
      await db.insert(productCategoriesTable).values(
        categories.map(slug => ({ productId: product.id, categorySlug: slug, isPrimary: slug === primary }))
      );
    }

    // Also auto-assign to new_arrivals in the join table
    const alreadyHasNewArrivals = categories.includes("new_arrivals");
    if (!alreadyHasNewArrivals) {
      await db.insert(productCategoriesTable).values({
        productId: product.id,
        categorySlug: "new_arrivals",
        isPrimary: false,
      }).onConflictDoNothing();
    }

    res.status(201).json({ product });
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/products/:id — update product fields + categories
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/admin/products/:id", authMiddleware, requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  // Handle categories update separately from product field updates
  const { categories, primaryCategory, ...rest } = body;

  const allowed = [
    "name","nameSo","category","description","descriptionSo",
    "estimatedChinaPrice","estimatedSomalilandPrice","estimatedShippingWeight","estimatedDeliveryDays",
    "availableColors","availableSizes","moq",
    // Admin-only internal business fields
    "supplierName","supplierLink","supplierSku","supplierCost",
    "actualShippingCost","platformProfit","agentCommission","shippingReserve","internalNotes",
    "status","tags","isFeatured","isPinned","isHidden","isArchived","displayOrder",
    "newArrivalsUntil","showOnHomepage","homepageSection",
  ];
  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const k of allowed) {
    if (k in rest) updates[k] = rest[k];
  }

  try {
    // Update categories if provided
    if (Array.isArray(categories) && categories.length > 0) {
      const primary = primaryCategory && categories.includes(primaryCategory)
        ? primaryCategory
        : categories[0];
      await syncCategories(id, categories, primary);
      // Keep products.category in sync (syncCategories already does this)
      // Remove it from the plain updates to avoid double-write
      delete updates.category;
    }

    if (Object.keys(updates).length > 1) { // more than just updatedAt
      const [product] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
      if (!product) return res.status(404).json({ error: "Not found" });
      res.json({ product });
    } else if (Array.isArray(categories)) {
      // Only categories were updated — fetch and return the product
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
      res.json({ product: product ?? null });
    } else {
      res.status(400).json({ error: "Nothing to update" });
    }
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
