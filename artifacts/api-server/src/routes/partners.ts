import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db } from "@workspace/db";
import { localPartnersTable } from "@workspace/db";

const router: IRouter = Router();

function requireAdmin(req: any, res: any): boolean {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return false; }
  if (req.user!.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return false; }
  return true;
}

// GET /partners — list active local partners (public)
router.get("/partners", async (_req, res): Promise<void> => {
  const partners = await db
    .select()
    .from(localPartnersTable)
    .where(eq(localPartnersTable.isActive, true))
    .orderBy(asc(localPartnersTable.displayOrder));
  res.json({ partners });
});

// GET /partners/:slug — single partner page (public)
router.get("/partners/:slug", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [partner] = await db
    .select()
    .from(localPartnersTable)
    .where(eq(localPartnersTable.slug, slug))
    .limit(1);

  if (!partner || !partner.isActive) {
    res.status(404).json({ error: "Partner not found" });
    return;
  }
  res.json({ partner });
});

// ── Admin CRUD ───────────────────────────────────────────────────────────────

// GET /admin/partners — list all partners including inactive
router.get("/admin/partners", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const partners = await db
    .select()
    .from(localPartnersTable)
    .orderBy(asc(localPartnersTable.displayOrder));
  res.json({ partners });
});

// POST /admin/partners — create partner
router.post("/admin/partners", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const {
    slug, name, nameSo, tagline, taglineSo, description, descriptionSo,
    address, phone, whatsapp, openingHours, logoPath, imagePaths, category, isActive,
  } = req.body;
  if (!slug?.trim() || !name?.trim()) { res.status(400).json({ error: "slug and name required" }); return; }

  const [partner] = await db.insert(localPartnersTable).values({
    slug: slug.trim(), name: name.trim(),
    nameSo: nameSo ?? null, tagline: tagline ?? null, taglineSo: taglineSo ?? null,
    description: description ?? null, descriptionSo: descriptionSo ?? null,
    address: address ?? null, phone: phone ?? null, whatsapp: whatsapp ?? null,
    openingHours: openingHours ?? null, logoPath: logoPath ?? null,
    imagePaths: imagePaths ? JSON.stringify(imagePaths) : null,
    category: category ?? null, isActive: isActive !== false,
  }).returning();

  res.status(201).json({ partner });
});

// PATCH /admin/partners/:id — update partner
router.patch("/admin/partners/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const allowed = [
    "name","nameSo","tagline","taglineSo","description","descriptionSo",
    "address","phone","whatsapp","openingHours","logoPath","imagePaths","category","isActive","isFeatured","slug",
  ] as const;
  const patch: Record<string, unknown> = {};
  for (const k of allowed) {
    if (k in req.body) {
      patch[k === "imagePaths" && Array.isArray(req.body[k]) ? "imagePaths" : k] =
        k === "imagePaths" && Array.isArray(req.body[k]) ? JSON.stringify(req.body[k]) : req.body[k];
    }
  }

  const [updated] = await db.update(localPartnersTable).set(patch).where(eq(localPartnersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ partner: updated });
});

// DELETE /admin/partners/:id
router.delete("/admin/partners/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(localPartnersTable).where(eq(localPartnersTable.id, id));
  res.json({ ok: true });
});

export default router;
