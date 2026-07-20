/**
 * Gallery API
 * Public: browse products, product detail, track views, serve product images
 * Authenticated: save/remove favorites, get recently viewed
 */
import { Readable } from "stream";
import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  productsTable, productImagesTable, productFavoritesTable, productViewsTable,
  ordersTable, orderImagesTable, productCategoriesTable,
} from "@workspace/db";
import { eq, and, desc, asc, ilike, inArray, sql, count } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { sendTrackedEmail } from "../lib/send-tracked-email.js";

const objectStorageService = new ObjectStorageService();

const router: IRouter = Router();

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/gallery/image/objects/*filePath — serve a product image publicly
//
// Product images are public gallery content; they must be viewable by
// unauthenticated visitors without a Bearer token.  Plain <img> tags do NOT
// send Authorization headers, so we cannot route through /storage/objects/*
// (which gates on req.isAuthenticated()).
//
// Security: we validate that the requested objectPath is registered in the
// product_images table before streaming.  Arbitrary private-storage paths
// that are NOT product images cannot be fetched through this endpoint.
// ─────────────────────────────────────────────────────────────────────────────
router.get("/gallery/image/objects/*filePath", async (req: Request, res: Response) => {
  try {
    const raw = req.params.filePath;
    const filePath = Array.isArray(raw) ? raw.join("/") : raw;
    const objectPath = `/objects/${filePath}`;

    // Security: only paths registered in product_images are allowed
    const [image] = await db
      .select({ id: productImagesTable.id })
      .from(productImagesTable)
      .where(eq(productImagesTable.objectPath, objectPath));

    if (!image) {
      res.status(404).json({ error: "Image not found" });
      return;
    }

    const file = await objectStorageService.getObjectEntityFile(objectPath);
    const response = await objectStorageService.downloadObject(file);

    res.status(response.status);
    response.headers.forEach((value: string, key: string) => res.setHeader(key, value));
    // Allow caching by public CDNs/browsers (product images do not change)
    res.setHeader("Cache-Control", "public, max-age=86400");

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (err) {
    if (err instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "Image not found in storage" });
      return;
    }
    console.error("Product image serve error:", err);
    res.status(500).json({ error: "Failed to serve image" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/gallery  — browse products (public)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/gallery", async (req: Request, res: Response) => {
  const {
    category, status, tag, featured, showOnHomepage, q,
    limit = "40", offset = "0", sort = "display_order",
  } = req.query as Record<string, string>;

  try {
    const conditions: any[] = [
      eq(productsTable.isHidden, false),
      eq(productsTable.isArchived, false),
    ];

    // Category filter: use product_categories join table for multi-category support
    if (category) {
      if (category === "new_arrivals") {
        // new_arrivals: auto-timestamp OR manual assignment in join table
        const manualIds = await db
          .select({ productId: productCategoriesTable.productId })
          .from(productCategoriesTable)
          .where(eq(productCategoriesTable.categorySlug, "new_arrivals"));
        const manualSet = manualIds.map(r => r.productId);
        if (manualSet.length > 0) {
          conditions.push(
            sql`(${productsTable.newArrivalsUntil} IS NOT NULL AND ${productsTable.newArrivalsUntil} > NOW()) OR ${productsTable.id} = ANY(ARRAY[${sql.join(manualSet.map(id => sql`${id}`), sql`, `)}]::int[])`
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
          return res.json({ total: 0, products: [] });
        }
      }
    }

    if (status)   conditions.push(eq(productsTable.status, status));
    if (featured === "true") conditions.push(eq(productsTable.isFeatured, true));
    if (showOnHomepage === "true") conditions.push(eq(productsTable.showOnHomepage, true));
    // tag filter: matches if the product's tags array contains the given tag slug
    if (tag) conditions.push(sql`${productsTable.tags} @> ARRAY[${tag}]::text[]`);
    if (q) conditions.push(ilike(productsTable.name, `%${q}%`));

    const orderCol = sort === "popular"     ? desc(productsTable.viewCount)
                   : sort === "favorites"   ? desc(productsTable.favoriteCount)
                   : sort === "newest"      ? desc(productsTable.createdAt)
                   :                          asc(productsTable.displayOrder);

    // Run count and products fetch in parallel
    const [totalResult, products] = await Promise.all([
      db.select({ total: count() }).from(productsTable).where(and(...conditions)),
      db
        .select({
          id: productsTable.id,
          slug: productsTable.slug,
          name: productsTable.name,
          nameSo: productsTable.nameSo,
          category: productsTable.category,
          description: productsTable.description,
          descriptionSo: productsTable.descriptionSo,
          // NOTE: field renamed to "price" — "estimatedChinaPrice" / "China Price" never surfaces to customers
          price: productsTable.estimatedChinaPrice,
          estimatedSomalilandPrice: productsTable.estimatedSomalilandPrice,
          estimatedShippingWeight: productsTable.estimatedShippingWeight,
          estimatedDeliveryDays: productsTable.estimatedDeliveryDays,
          availableColors: productsTable.availableColors,
          availableSizes: productsTable.availableSizes,
          moq: productsTable.moq,
          status: productsTable.status,
          tags: productsTable.tags,
          isFeatured: productsTable.isFeatured,
          isPinned: productsTable.isPinned,
          displayOrder: productsTable.displayOrder,
          viewCount: productsTable.viewCount,
          favoriteCount: productsTable.favoriteCount,
          quotationRequestCount: productsTable.quotationRequestCount,
          createdAt: productsTable.createdAt,
          // NEVER include: supplierName, supplierLink, supplierSku, supplierCost,
          // actualShippingCost, platformProfit, agentCommission, shippingReserve, internalNotes
        })
        .from(productsTable)
        .where(and(...conditions))
        .orderBy(desc(productsTable.isPinned), orderCol)
        .limit(parseInt(limit))
        .offset(parseInt(offset)),
    ]);

    const total = totalResult[0]?.total ?? 0;

    // Attach cover image and categories for each product
    const productIds = products.map(p => p.id);
    const [covers, catRows] = await Promise.all([
      productIds.length
        ? db.select().from(productImagesTable)
            .where(and(
              inArray(productImagesTable.productId, productIds),
              eq(productImagesTable.isCover, true),
            ))
        : [],
      productIds.length
        ? db.select().from(productCategoriesTable)
            .where(inArray(productCategoriesTable.productId, productIds))
        : [],
    ]);

    const coverMap = new Map((covers as any[]).map(c => [c.productId, c.objectPath]));
    const catMap = new Map<number, { slug: string; isPrimary: boolean }[]>();
    for (const row of catRows as any[]) {
      const arr = catMap.get(row.productId) ?? [];
      arr.push({ slug: row.categorySlug, isPrimary: row.isPrimary });
      catMap.set(row.productId, arr);
    }

    // If user is logged in, fetch their favorites for this set
    let userFavs = new Set<number>();
    if (req.isAuthenticated && req.isAuthenticated() && (req as any).user) {
      const uid = (req as any).user.id;
      const favs = productIds.length
        ? await db.select({ productId: productFavoritesTable.productId })
            .from(productFavoritesTable)
            .where(and(
              eq(productFavoritesTable.userId, uid),
              inArray(productFavoritesTable.productId, productIds),
            ))
        : [];
      userFavs = new Set(favs.map(f => f.productId));
    }

    res.json({
      total,
      products: products.map(p => ({
        ...p,
        coverImage: coverMap.get(p.id) ?? null,
        isFavorited: userFavs.has(p.id),
        categories: catMap.get(p.id) ?? [],
        // Admin-only fields are NOT selected above — safe to spread
      })),
    });
  } catch (err) {
    console.error("Gallery list error:", err);
    res.status(500).json({ error: "Failed to load gallery" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/gallery/favorites — authenticated user's saved products
// IMPORTANT: must be registered BEFORE /:slug so "favorites" isn't captured as
// a product slug.
// ─────────────────────────────────────────────────────────────────────────────
router.get("/gallery/favorites", authMiddleware, async (req: Request, res: Response) => {
  const userId = (req as any).user!.id;
  try {
    const favs = await db
      .select({
        id: productsTable.id,
        slug: productsTable.slug,
        name: productsTable.name,
        nameSo: productsTable.nameSo,
        category: productsTable.category,
        price: productsTable.estimatedChinaPrice,
        status: productsTable.status,
        tags: productsTable.tags,
        // NEVER include admin-only fields here
      })
      .from(productFavoritesTable)
      .innerJoin(productsTable, eq(productFavoritesTable.productId, productsTable.id))
      .where(and(
        eq(productFavoritesTable.userId, userId),
        eq(productsTable.isHidden, false),
        eq(productsTable.isArchived, false),
      ))
      .orderBy(desc(productFavoritesTable.createdAt));

    // Fetch cover images in a single query
    const productIds = favs.map(p => p.id);
    const covers = productIds.length
      ? await db
          .select({ productId: productImagesTable.productId, objectPath: productImagesTable.objectPath })
          .from(productImagesTable)
          .where(and(
            inArray(productImagesTable.productId, productIds),
            eq(productImagesTable.isCover, true),
          ))
      : [];
    const coverMap = new Map((covers as any[]).map(c => [c.productId, c.objectPath]));

    res.json({
      favorites: favs.map(p => ({
        ...p,
        coverImage: coverMap.get(p.id) ?? null,
        isFavorited: true,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load favorites" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/gallery/:slug — product detail (public)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/gallery/:slug", async (req: Request, res: Response) => {
  try {
    const [product] = await db
      .select({
        id: productsTable.id,
        slug: productsTable.slug,
        name: productsTable.name,
        nameSo: productsTable.nameSo,
        category: productsTable.category,
        description: productsTable.description,
        descriptionSo: productsTable.descriptionSo,
        price: productsTable.estimatedChinaPrice,
        estimatedSomalilandPrice: productsTable.estimatedSomalilandPrice,
        estimatedShippingWeight: productsTable.estimatedShippingWeight,
        estimatedDeliveryDays: productsTable.estimatedDeliveryDays,
        availableColors: productsTable.availableColors,
        availableSizes: productsTable.availableSizes,
        moq: productsTable.moq,
        status: productsTable.status,
        tags: productsTable.tags,
        isFeatured: productsTable.isFeatured,
        viewCount: productsTable.viewCount,
        favoriteCount: productsTable.favoriteCount,
        quotationRequestCount: productsTable.quotationRequestCount,
        createdAt: productsTable.createdAt,
        // NEVER include: supplierName, supplierLink, supplierSku, supplierCost,
        // actualShippingCost, platformProfit, agentCommission, shippingReserve, internalNotes
      })
      .from(productsTable)
      .where(and(
        eq(productsTable.slug, req.params.slug),
        eq(productsTable.isHidden, false),
        eq(productsTable.isArchived, false),
      ));

    if (!product) return res.status(404).json({ error: "Product not found" });

    const [images, catRows] = await Promise.all([
      db.select()
        .from(productImagesTable)
        .where(eq(productImagesTable.productId, product.id))
        .orderBy(desc(productImagesTable.isCover), asc(productImagesTable.displayOrder)),
      db.select()
        .from(productCategoriesTable)
        .where(eq(productCategoriesTable.productId, product.id)),
    ]);

    const productCategories = catRows.map(r => ({ slug: r.categorySlug, isPrimary: r.isPrimary }));

    // Increment view count async (fire and forget)
    const sessionId = (req as any).sessionID ?? null;
    const userId = (req as any).user?.id ?? null;
    db.update(productsTable)
      .set({ viewCount: sql`${productsTable.viewCount} + 1` })
      .where(eq(productsTable.id, product.id))
      .catch(() => {});
    db.insert(productViewsTable)
      .values({ productId: product.id, userId, sessionId })
      .catch(() => {});

    let isFavorited = false;
    if (userId) {
      const [fav] = await db.select()
        .from(productFavoritesTable)
        .where(and(
          eq(productFavoritesTable.userId, userId),
          eq(productFavoritesTable.productId, product.id),
        ));
      isFavorited = !!fav;
    }

    res.json({ product: { ...product, images, isFavorited, categories: productCategories } });
  } catch (err) {
    console.error("Product detail error:", err);
    res.status(500).json({ error: "Failed to load product" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/gallery/:slug/preview — admin-only preview (bypasses hidden/archived)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/gallery/:slug/preview", authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return res.status(403).json({ error: "Forbidden: admin preview only" });
  }
  try {
    const [product] = await db
      .select({
        id: productsTable.id,
        slug: productsTable.slug,
        name: productsTable.name,
        nameSo: productsTable.nameSo,
        category: productsTable.category,
        description: productsTable.description,
        descriptionSo: productsTable.descriptionSo,
        price: productsTable.estimatedChinaPrice,
        estimatedSomalilandPrice: productsTable.estimatedSomalilandPrice,
        estimatedShippingWeight: productsTable.estimatedShippingWeight,
        estimatedDeliveryDays: productsTable.estimatedDeliveryDays,
        availableColors: productsTable.availableColors,
        availableSizes: productsTable.availableSizes,
        moq: productsTable.moq,
        status: productsTable.status,
        tags: productsTable.tags,
        isFeatured: productsTable.isFeatured,
        viewCount: productsTable.viewCount,
        favoriteCount: productsTable.favoriteCount,
        quotationRequestCount: productsTable.quotationRequestCount,
        createdAt: productsTable.createdAt,
        isHidden: productsTable.isHidden,
        isArchived: productsTable.isArchived,
      })
      .from(productsTable)
      .where(eq(productsTable.slug, req.params.slug));

    if (!product) return res.status(404).json({ error: "Product not found" });

    const images = await db.select()
      .from(productImagesTable)
      .where(eq(productImagesTable.productId, product.id))
      .orderBy(desc(productImagesTable.isCover), asc(productImagesTable.displayOrder));

    res.json({ product: { ...product, images, isFavorited: false }, isAdminPreview: true });
  } catch (err) {
    console.error("Product preview error:", err);
    res.status(500).json({ error: "Failed to load product preview" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/gallery/:id/favorite  — save a favorite
// DELETE /api/gallery/:id/favorite — remove a favorite
// ─────────────────────────────────────────────────────────────────────────────
router.post("/gallery/:id/favorite", authMiddleware, async (req: Request, res: Response) => {
  const productId = parseInt(req.params.id);
  const userId = (req as any).user!.id;
  try {
    const [existing] = await db.select()
      .from(productFavoritesTable)
      .where(and(
        eq(productFavoritesTable.userId, userId),
        eq(productFavoritesTable.productId, productId),
      ));
    if (existing) return res.json({ ok: true, action: "already_favorited" });

    await db.insert(productFavoritesTable).values({ userId, productId });
    await db.update(productsTable)
      .set({ favoriteCount: sql`${productsTable.favoriteCount} + 1` })
      .where(eq(productsTable.id, productId));

    res.json({ ok: true, action: "favorited" });
  } catch (err) {
    res.status(500).json({ error: "Failed to save favorite" });
  }
});

router.delete("/gallery/:id/favorite", authMiddleware, async (req: Request, res: Response) => {
  const productId = parseInt(req.params.id);
  const userId = (req as any).user!.id;
  try {
    await db.delete(productFavoritesTable).where(and(
      eq(productFavoritesTable.userId, userId),
      eq(productFavoritesTable.productId, productId),
    ));
    await db.update(productsTable)
      .set({ favoriteCount: sql`GREATEST(${productsTable.favoriteCount} - 1, 0)` })
      .where(eq(productsTable.id, productId));

    res.json({ ok: true, action: "unfavorited" });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove favorite" });
  }
});

// /gallery/favorites is now registered before /:slug — see above.

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/gallery/:slug/inquiry — price inquiry for a product
//
// Any visitor (guest or logged-in) can submit an inquiry for a specific product.
// Creates a sourcing order linked to the product, attaches the cover image,
// and notifies admin.
// ─────────────────────────────────────────────────────────────────────────────
router.post("/gallery/:slug/inquiry", async (req: Request, res: Response) => {
  const { slug } = req.params;
  const {
    customerPhone,
    customerEmail,
    preferredContact,
    quantity,
    size,
    color,
    customerNotes,
  } = req.body ?? {};

  const user = (req as any).user ?? null;
  const isAuthenticated = !!user;

  // Guests must supply at least one contact method
  const phone = customerPhone?.toString().trim() || null;
  const email = customerEmail?.toString().trim() || (isAuthenticated ? (user.email ?? null) : null);

  if (!isAuthenticated && !phone && !email) {
    return res.status(400).json({
      error: "Fadlan geli lambarka telefoonka ama iimaylka si aan kuugu soo dirno qiimaha. / Please enter a phone number or email so we can send you the quotation.",
    });
  }

  try {
    // Fetch product
    const [product] = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        nameSo: productsTable.nameSo,
        slug: productsTable.slug,
      })
      .from(productsTable)
      .where(and(
        eq(productsTable.slug, slug),
        eq(productsTable.isHidden, false),
        eq(productsTable.isArchived, false),
      ));

    if (!product) return res.status(404).json({ error: "Product not found" });

    // Fetch all images ordered: cover first, then by display order
    const productImages = await db
      .select({ objectPath: productImagesTable.objectPath, isCover: productImagesTable.isCover, displayOrder: productImagesTable.displayOrder })
      .from(productImagesTable)
      .where(eq(productImagesTable.productId, product.id))
      .orderBy(sql`${productImagesTable.isCover} DESC, ${productImagesTable.displayOrder} ASC`);

    const coverImg = productImages.find(i => i.isCover) ?? productImages[0] ?? null;

    const customerId: string | null = user?.id ?? null;
    const customerName: string | null = user
      ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || null
      : null;

    const qty = Math.max(1, parseInt(String(quantity ?? 1), 10) || 1);
    const displayName = product.name ?? product.nameSo ?? "Alaab Cusub";

    // Resolve preferred contact: authenticated users default to "inbox"
    const resolvedPreferred: string = isAuthenticated
      ? "inbox"
      : (preferredContact?.toString() || (phone ? "phone" : "email"));

    // Create sourcing order
    const [order] = await db.insert(ordersTable).values({
      platform: "product_inquiry",
      productId: product.id,
      productName: displayName,
      productSlug: product.slug,
      customerId,
      customerPhone: phone,
      customerEmail: email,
      customerName,
      preferredContact: resolvedPreferred,
      quantity: qty,
      size: size?.toString().trim() || null,
      color: color?.toString().trim() || null,
      customerNotes: customerNotes?.toString().trim() || null,
      status: "pending_review",
    } as any).returning();

    // Set human-readable ref
    const ref = `DYF-${order.id.toString().padStart(4, "0")}`;
    await db.update(ordersTable).set({ ref } as any).where(eq(ordersTable.id, order.id));

    // Attach all product images so agent can see full product gallery without re-asking
    for (const img of productImages) {
      await db.insert(orderImagesTable).values({
        orderId: order.id,
        objectPath: img.objectPath,
        uploadedBy: "product",   // "product" tag lets admin/agent UI distinguish from customer uploads
      });
    }

    // Increment quotation request count
    db.update(productsTable)
      .set({ quotationRequestCount: sql`${productsTable.quotationRequestCount} + 1` })
      .where(eq(productsTable.id, product.id))
      .catch(() => {});

    // Build contact confirmation message for the customer
    let contactConfirmation = "";
    if (resolvedPreferred === "inbox") {
      contactConfirmation = "Codsigaagu wuxuu ku jiraa Dalbo Inbox-kaaga. / Your request is in your Dalbo Inbox.";
    } else if (resolvedPreferred === "email" && email) {
      contactConfirmation = `Waxaan ku soo diri doonaa qiimaha ${email} / We will send your quotation to ${email}.`;
    } else if (phone) {
      contactConfirmation = `Waxaan ku soo diri doonaa qiimaha ${phone} / We will send your quotation to ${phone}.`;
    }

    // Notify admin
    const adminEmail = process.env.SMTP_ADMIN_EMAIL;
    if (adminEmail) {
      const waDigits = phone?.replace(/\D/g, '') || '';
      const productThumbUrl = coverImg
        ? `https://dalboiyofaido.com/api/gallery/image${coverImg.objectPath}`
        : null;
      const productPageUrl = `https://dalboiyofaido.com/gallery/${product.slug}`;
      const customerFullName = user
        ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email || null
        : null;

      sendTrackedEmail({
        to: adminEmail,
        subject: `📋 Qiimo su'aal ${ref} — ${displayName}`,
        html: `<h2 style="margin:0 0 4px;font-size:18px">New Price Inquiry</h2>
<p style="color:#666;margin:0 0 16px;font-size:13px">A customer has asked for the price of a product.</p>

${productThumbUrl ? `
<div style="display:flex;align-items:center;gap:16px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:16px;margin-bottom:20px;max-width:520px">
  <img src="${productThumbUrl}" alt="${displayName}" style="width:80px;height:80px;object-fit:contain;border-radius:8px;background:#fff;border:1px solid #e5e7eb;flex-shrink:0"/>
  <div>
    <p style="font-weight:bold;font-size:15px;margin:0 0 4px">${displayName}</p>
    <p style="margin:0"><a href="${productPageUrl}" style="color:#1e3a5f;font-size:13px">View product page ↗</a></p>
  </div>
</div>` : ''}

<table cellpadding="7" style="border-collapse:collapse;width:100%;max-width:520px;font-size:14px">
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;width:160px;vertical-align:top;padding:8px 0">Reference</td>
    <td style="font-weight:bold">${ref}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Customer</td>
    <td>${customerFullName || '<em style="color:#999">Guest</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Phone</td>
    <td>${phone
      ? `${phone}${waDigits ? ` &nbsp;<a href="https://wa.me/${waDigits}" style="color:#25D366;font-weight:600">WhatsApp ↗</a>` : ''}`
      : '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Email</td>
    <td>${email
      ? `<a href="mailto:${email}" style="color:#1e3a5f">${email}</a>`
      : '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Preferred Contact</td>
    <td>${resolvedPreferred}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Quantity</td>
    <td>${qty}</td>
  </tr>
  ${size ? `<tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Size</td>
    <td>${size}</td>
  </tr>` : ''}
  ${color ? `<tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Color</td>
    <td>${color}</td>
  </tr>` : ''}
  ${customerNotes ? `<tr>
    <td style="color:#666;vertical-align:top;padding:8px 0">Message</td>
    <td style="white-space:pre-wrap">${customerNotes}</td>
  </tr>` : ''}
</table>

<p style="margin-top:20px">
  <a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">View Inquiry →</a>
</p>`,
        context: "product_inquiry_submitted",
        orderId: order.id,
      }).catch(() => {});
    }

    // Customer confirmation email (if email address is available)
    if (email) {
      sendTrackedEmail({
        to: email,
        subject: `Codsigaagu waa la helay — Inquiry received (${ref})`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
<div style="background:#1e3a5f;padding:24px 32px;border-radius:12px 12px 0 0">
  <h1 style="color:#fff;margin:0;font-size:20px">Codsigaagu waa la helay</h1>
  <p style="color:#fbbf24;margin:4px 0 0;font-size:13px">Price inquiry received — ${ref}</p>
</div>
<div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
  <p style="color:#374151">Codsigaaga qiimaha alaabta waa la helay. Waxaan la xiriiri doonaa si aan u sheegsanno qiimaha.<br>
  <em>Your price inquiry has been received. We will review it and send you a quotation shortly.</em></p>
  <table cellpadding="6" style="border-collapse:collapse;width:100%;margin:16px 0;background:#f9fafb;border-radius:8px">
    <tr><td style="color:#6b7280;width:130px;padding:8px 10px">Reference</td><td style="font-weight:bold;padding:8px 10px">${ref}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Product</td><td style="padding:8px 10px">${displayName}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Quantity</td><td style="padding:8px 10px">${qty}</td></tr>
    ${size ? `<tr><td style="color:#6b7280;padding:8px 10px">Size</td><td style="padding:8px 10px">${size}</td></tr>` : ''}
    ${color ? `<tr><td style="color:#6b7280;padding:8px 10px">Color</td><td style="padding:8px 10px">${color}</td></tr>` : ''}
  </table>
  <p style="color:#374151;font-size:14px">${contactConfirmation}</p>
  <p style="margin-top:20px">
    <a href="https://dalboiyofaido.com/track/${ref}" style="background:#1e3a5f;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">La soco Codsigaaga — Track Inquiry</a>
  </p>
  <p style="color:#6b7280;font-size:13px;margin-top:24px;border-top:1px solid #f3f4f6;padding-top:16px">
    Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido &middot; <a href="https://dalboiyofaido.com">dalboiyofaido.com</a>
  </p>
</div>
</div>`,
        context: 'product_inquiry_customer',
        orderId: order.id,
      }).catch(() => {});
    }

    res.json({ ok: true, ref, id: order.id, contactConfirmation });
  } catch (err) {
    console.error("Product inquiry error:", err);
    res.status(500).json({ error: "Failed to submit inquiry" });
  }
});

export default router;
