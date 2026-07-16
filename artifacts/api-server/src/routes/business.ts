/**
 * business.ts — routes for the "Start Your Dream Business" feature.
 *
 * Customer routes:
 *   POST   /business-requests        — submit a new request (auth required)
 *   GET    /business-requests/mine   — list own requests (auth required)
 *
 * Admin routes:
 *   GET    /admin/business-requests         — list all requests
 *   PATCH  /admin/business-requests/:id     — update status / admin notes
 */

import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@workspace/db";
import { businessRequestsTable, BUSINESS_TYPES } from "@workspace/db";

const router: IRouter = Router();

// ── helpers ────────────────────────────────────────────────────────────────

function requireAuth(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Authentication required" });
    return false;
  }
  return true;
}

function requireAdmin(req: any, res: any): boolean {
  if (!req.isAuthenticated() || req.user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return false;
  }
  return true;
}

// ── validation schemas ──────────────────────────────────────────────────────

const SubmitRequestBody = z.object({
  businessType: z.enum(BUSINESS_TYPES),
  budgetUsd:    z.number().positive().finite(),
  description:  z.string().min(10).max(5000),
});

const AdminUpdateBody = z.object({
  status:     z.enum(["pending", "reviewing", "contacted", "closed"]).optional(),
  adminNotes: z.string().max(2000).optional(),
});

const AdminUpdateParams = z.object({ id: z.coerce.number().int().positive() });

// ── customer routes ─────────────────────────────────────────────────────────

// POST /business-requests
router.post("/business-requests", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const parsed = SubmitRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [request] = await db
    .insert(businessRequestsTable)
    .values({
      customerId:   req.user!.id,
      businessType: parsed.data.businessType,
      budgetUsd:    String(parsed.data.budgetUsd),
      description:  parsed.data.description,
    })
    .returning();

  res.status(201).json(request);
});

// GET /business-requests/mine
router.get("/business-requests/mine", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const requests = await db
    .select()
    .from(businessRequestsTable)
    .where(eq(businessRequestsTable.customerId, req.user!.id))
    .orderBy(desc(businessRequestsTable.createdAt));

  res.json(requests);
});

// ── admin routes ────────────────────────────────────────────────────────────

// GET /admin/business-requests
router.get("/admin/business-requests", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const limit = Math.min(Number(req.query.limit ?? 100), 500);
  const requests = await db
    .select()
    .from(businessRequestsTable)
    .orderBy(desc(businessRequestsTable.createdAt))
    .limit(limit);

  res.json({ requests, total: requests.length });
});

// PATCH /admin/business-requests/:id
router.patch("/admin/business-requests/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = AdminUpdateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const body = AdminUpdateBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.flatten() });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.status !== undefined)     updateData.status     = body.data.status;
  if (body.data.adminNotes !== undefined) updateData.adminNotes = body.data.adminNotes;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(businessRequestsTable)
    .set(updateData)
    .where(eq(businessRequestsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(updated);
});

export default router;
