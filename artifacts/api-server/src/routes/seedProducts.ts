/**
 * TEMPORARY — One-time product seeder endpoint.
 * Protected by SEED_SECRET env var. Remove this file after seeding is done.
 *
 * POST /api/internal/seed-products
 * Authorization: Bearer {SEED_SECRET}
 * Body: { products: [{ product: {...}, images: [{objectPath, isCover, displayOrder}] }] }
 */
import { Router, type Request, type Response } from 'express';
import { db } from '@workspace/db';
import { productsTable, productImagesTable } from '@workspace/db';
import { eq } from 'drizzle-orm';

const router = Router();

router.post('/internal/seed-products', async (req: Request, res: Response): Promise<void> => {
  const secret = process.env.SEED_SECRET;
  if (!secret) { res.status(503).json({ error: 'Seed endpoint disabled' }); return; }

  const authHeader = req.headers['authorization'] ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (token !== secret) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const { products } = req.body as {
    products: Array<{
      product: Record<string, unknown>;
      images: Array<{ objectPath: string; isCover: boolean; displayOrder: number }>;
    }>;
  };

  if (!Array.isArray(products) || products.length === 0) {
    res.status(400).json({ error: 'products array required' }); return;
  }

  const results = [];

  for (const { product, images } of products) {
    // Ensure slug is unique
    let slug = product.slug as string;
    const [existing] = await db.select({ id: productsTable.id })
      .from(productsTable).where(eq(productsTable.slug, slug));
    if (existing) slug = `${slug}-${Date.now()}`;

    const [created] = await db.insert(productsTable).values({
      slug,
      name: product.name as string,
      nameSo: (product.name_so as string | null) ?? null,
      category: product.category as string,
      description: (product.description as string | null) ?? null,
      descriptionSo: (product.description_so as string | null) ?? null,
      availableColors: (product.available_colors as string[] | null) ?? null,
      moq: (product.moq as number | null) ?? null,
      status: (product.status as string) ?? 'available',
      tags: (product.tags as string[] | null) ?? null,
      supplierCost: (product.supplier_cost as string | null) ?? null,
      internalNotes: (product.internal_notes as string | null) ?? null,
      isHidden: (product.is_hidden as boolean) ?? true,
      isFeatured: false,
      isPinned: false,
      isArchived: false,
      displayOrder: (product.display_order as number) ?? 0,
    }).returning();

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      // If setting cover, clear any previous
      if (img.isCover) {
        await db.update(productImagesTable)
          .set({ isCover: false })
          .where(eq(productImagesTable.productId, created.id));
      }
      await db.insert(productImagesTable).values({
        productId: created.id,
        objectPath: img.objectPath,
        isCover: img.isCover,
        displayOrder: img.displayOrder ?? i,
      });
    }

    results.push({ id: created.id, slug: created.slug, name: created.name });
  }

  res.status(201).json({ created: results.length, products: results });
});

export default router;
