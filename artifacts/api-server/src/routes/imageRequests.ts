/**
 * Image Request Routes
 *
 * Public:
 *   POST /image-requests/upload-url   — presigned URL for file upload (no auth)
 *   POST /image-requests              — submit new image request (no auth)
 *   GET  /image-requests/:ref         — customer status view (no auth, filtered)
 *
 * Admin:
 *   GET    /admin/image-requests       — list all requests
 *   GET    /admin/image-requests/:id   — detail
 *   PATCH  /admin/image-requests/:id   — update status / assign / notes
 *   POST   /admin/image-requests/:id/messages — send message
 *
 * ISP:
 *   GET   /isp/image-requests          — assigned requests
 *   GET   /isp/image-requests/:id      — detail
 *   PATCH /isp/image-requests/:id/sourcing  — fill price/lead time/availability
 *   POST  /isp/image-requests/:id/messages  — send message
 */

import { Router, type IRouter } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import {
  imageRequestsTable,
  imageRequestFilesTable,
  imageRequestMessagesTable,
  agentProfilesTable,
  usersTable,
} from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// ─── Guards ───────────────────────────────────────────────────────────────────

function requireAdmin(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  if (req.user.role !== "admin" && req.user.role !== "staff") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

function requireIsp(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  const r = req.user.role;
  if (r !== "international_sourcing_partner" && r !== "admin" && r !== "staff") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRef(id: number) {
  return `DYF-${id.toString().padStart(4, "0")}`;
}

// ─── Public: get presigned upload URL (no auth) ───────────────────────────────

router.post("/image-requests/upload-url", async (req, res) => {
  try {
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    req.log.error({ err }, "image-request upload-url error");
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

// ─── Public: submit image request ────────────────────────────────────────────

const submitSchema = z.object({
  customerName: z.string().min(2).max(100),
  phoneNumber: z.string().min(5).max(30),
  city: z.string().min(1).max(80),
  quantity: z.number().int().positive().optional(),
  description: z.string().max(1000).optional(),
  objectPaths: z.array(z.string()).min(1).max(10),
});

router.post("/image-requests", async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
  }
  const { customerName, phoneNumber, city, quantity, description, objectPaths } = parsed.data;

  try {
    const [request] = await db
      .insert(imageRequestsTable)
      .values({ ref: "TEMP", customerName, phoneNumber, city, quantity, description, status: "new" })
      .returning();

    // Set real ref now that we have the id
    const ref = makeRef(request.id);
    await db.update(imageRequestsTable).set({ ref }).where(eq(imageRequestsTable.id, request.id));

    // Store file paths
    if (objectPaths.length > 0) {
      await db.insert(imageRequestFilesTable).values(
        objectPaths.map((p) => ({ requestId: request.id, objectPath: p, uploadedBy: "customer" }))
      );
    }

    res.json({ success: true, ref, id: request.id });
  } catch (err) {
    req.log.error({ err }, "image-request submit error");
    res.status(500).json({ error: "Failed to submit request" });
  }
});

// ─── Public: customer status view by ref ─────────────────────────────────────

router.get("/image-requests/:ref", async (req, res) => {
  const { ref } = req.params;

  try {
    const [request] = await db
      .select()
      .from(imageRequestsTable)
      .where(eq(imageRequestsTable.ref, ref.toUpperCase()));

    if (!request) return res.status(404).json({ error: "Not found" });

    // ISP-uploaded files for the customer (product photos they can see)
    const ispFiles = await db
      .select()
      .from(imageRequestFilesTable)
      .where(and(eq(imageRequestFilesTable.requestId, request.id), eq(imageRequestFilesTable.uploadedBy, "isp")));

    // Public messages (non-internal)
    const messages = await db
      .select()
      .from(imageRequestMessagesTable)
      .where(and(eq(imageRequestMessagesTable.requestId, request.id), eq(imageRequestMessagesTable.isInternal, false)))
      .orderBy(imageRequestMessagesTable.createdAt);

    res.json({
      ref: request.ref,
      status: request.status,
      foundProduct: request.foundProduct,
      finalPrice: request.finalPrice,
      availability: request.availability,
      leadTime: request.leadTime,
      ispFiles,
      messages,
      createdAt: request.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "image-request status fetch error");
    res.status(500).json({ error: "Failed to fetch request" });
  }
});

// ─── Admin: list agents for assignment dropdown ───────────────────────────────

router.get("/admin/image-request-agents", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const agents = await db
      .select({
        id: agentProfilesTable.id,
        agentId: agentProfilesTable.agentId,
        fullName: agentProfilesTable.fullName,
        city: agentProfilesTable.city,
        status: agentProfilesTable.status,
        email: usersTable.email,
      })
      .from(agentProfilesTable)
      .leftJoin(usersTable, eq(usersTable.id, agentProfilesTable.userId))
      .where(eq(agentProfilesTable.status, "active"))
      .orderBy(agentProfilesTable.fullName);
    res.json(agents);
  } catch (err) {
    req.log.error({ err }, "admin image-request-agents error");
    res.status(500).json({ error: "Failed to fetch agents" });
  }
});

// ─── Admin: list all requests ─────────────────────────────────────────────────

router.get("/admin/image-requests", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const requests = await db
      .select()
      .from(imageRequestsTable)
      .orderBy(desc(imageRequestsTable.createdAt));

    // Attach files for each request
    const withFiles = await Promise.all(
      requests.map(async (r) => {
        const files = await db
          .select()
          .from(imageRequestFilesTable)
          .where(eq(imageRequestFilesTable.requestId, r.id));
        return { ...r, files };
      })
    );

    req.log.info(
      { count: withFiles.length, adminId: req.user.id },
      "admin image-requests list"
    );
    res.json(withFiles);
  } catch (err) {
    req.log.error({ err }, "admin image-requests list error");
    res.status(500).json({ error: "Failed to fetch requests" });
  }
});

// ─── Admin: get single request ────────────────────────────────────────────────

router.get("/admin/image-requests/:id", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const [request] = await db.select().from(imageRequestsTable).where(eq(imageRequestsTable.id, id));
    if (!request) return res.status(404).json({ error: "Not found" });

    const files = await db.select().from(imageRequestFilesTable).where(eq(imageRequestFilesTable.requestId, id));
    const messages = await db
      .select()
      .from(imageRequestMessagesTable)
      .where(eq(imageRequestMessagesTable.requestId, id))
      .orderBy(imageRequestMessagesTable.createdAt);

    res.json({ ...request, files, messages });
  } catch (err) {
    req.log.error({ err }, "admin image-request detail error");
    res.status(500).json({ error: "Failed to fetch request" });
  }
});

// ─── Admin: update request ────────────────────────────────────────────────────

const adminUpdateSchema = z.object({
  status: z.enum(["new","reviewing","assigned","price_being_checked","waiting_for_customer","approved","closed"]).optional(),
  assignedAgentId: z.number().int().nullable().optional(),
  assignedIspId: z.string().nullable().optional(),
  internalNotes: z.string().optional(),
}).strict();

router.patch("/admin/image-requests/:id", async (req: any, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = adminUpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });

  try {
    const [updated] = await db
      .update(imageRequestsTable)
      .set(parsed.data)
      .where(eq(imageRequestsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "admin image-request update error");
    res.status(500).json({ error: "Failed to update request" });
  }
});

// ─── Admin: send message ──────────────────────────────────────────────────────

router.post("/admin/image-requests/:id/messages", async (req: any, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const { content, isInternal = false } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: "content required" });

  try {
    const [msg] = await db
      .insert(imageRequestMessagesTable)
      .values({ requestId: id, senderRole: "admin", content: content.trim(), isInternal })
      .returning();
    res.json(msg);
  } catch (err) {
    req.log.error({ err }, "admin image-request message error");
    res.status(500).json({ error: "Failed to send message" });
  }
});

// ─── ISP: list assigned requests ─────────────────────────────────────────────

router.get("/isp/image-requests", async (req: any, res) => {
  if (!requireIsp(req, res)) return;
  try {
    const isAdmin = req.user.role === "admin";
    const requests = isAdmin
      ? await db.select().from(imageRequestsTable).orderBy(desc(imageRequestsTable.createdAt))
      : await db
          .select()
          .from(imageRequestsTable)
          .where(eq(imageRequestsTable.assignedIspId, req.user.id))
          .orderBy(desc(imageRequestsTable.createdAt));

    const withFiles = await Promise.all(
      requests.map(async (r) => {
        const files = await db.select().from(imageRequestFilesTable).where(eq(imageRequestFilesTable.requestId, r.id));
        return { ...r, files };
      })
    );

    res.json(withFiles);
  } catch (err) {
    req.log.error({ err }, "isp image-requests list error");
    res.status(500).json({ error: "Failed to fetch requests" });
  }
});

// ─── ISP: get single assigned request ────────────────────────────────────────

router.get("/isp/image-requests/:id", async (req: any, res) => {
  if (!requireIsp(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const [request] = await db.select().from(imageRequestsTable).where(eq(imageRequestsTable.id, id));
    if (!request) return res.status(404).json({ error: "Not found" });

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && request.assignedIspId !== req.user.id) {
      return res.status(403).json({ error: "Not assigned to you" });
    }

    const files = await db.select().from(imageRequestFilesTable).where(eq(imageRequestFilesTable.requestId, id));
    const messages = await db
      .select()
      .from(imageRequestMessagesTable)
      .where(eq(imageRequestMessagesTable.requestId, id))
      .orderBy(imageRequestMessagesTable.createdAt);

    res.json({ ...request, files, messages });
  } catch (err) {
    req.log.error({ err }, "isp image-request detail error");
    res.status(500).json({ error: "Failed to fetch request" });
  }
});

// ─── ISP: update sourcing details ────────────────────────────────────────────

const ispSourcingSchema = z.object({
  foundProduct: z.boolean().optional(),
  finalPrice: z.string().max(100).optional(),
  availability: z.string().max(200).optional(),
  leadTime: z.string().max(200).optional(),
  internalNotes: z.string().max(2000).optional(),
  newObjectPaths: z.array(z.string()).max(10).optional(),
});

router.patch("/isp/image-requests/:id/sourcing", async (req: any, res) => {
  if (!requireIsp(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = ispSourcingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  try {
    const [request] = await db.select().from(imageRequestsTable).where(eq(imageRequestsTable.id, id));
    if (!request) return res.status(404).json({ error: "Not found" });

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && request.assignedIspId !== req.user.id) {
      return res.status(403).json({ error: "Not assigned to you" });
    }

    const { newObjectPaths, ...fields } = parsed.data;

    const [updated] = await db
      .update(imageRequestsTable)
      .set(fields)
      .where(eq(imageRequestsTable.id, id))
      .returning();

    if (newObjectPaths && newObjectPaths.length > 0) {
      await db.insert(imageRequestFilesTable).values(
        newObjectPaths.map((p) => ({ requestId: id, objectPath: p, uploadedBy: "isp" }))
      );
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "isp image-request sourcing update error");
    res.status(500).json({ error: "Failed to update sourcing" });
  }
});

// ─── ISP: send message ────────────────────────────────────────────────────────

router.post("/isp/image-requests/:id/messages", async (req: any, res) => {
  if (!requireIsp(req, res)) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const { content, isInternal = false } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: "content required" });

  try {
    const [request] = await db.select().from(imageRequestsTable).where(eq(imageRequestsTable.id, id));
    if (!request) return res.status(404).json({ error: "Not found" });

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && request.assignedIspId !== req.user.id) {
      return res.status(403).json({ error: "Not assigned to you" });
    }

    const senderRole = req.user.role === "admin" ? "admin" : "isp";
    const [msg] = await db
      .insert(imageRequestMessagesTable)
      .values({ requestId: id, senderRole, content: content.trim(), isInternal })
      .returning();

    res.json(msg);
  } catch (err) {
    req.log.error({ err }, "isp image-request message error");
    res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;
