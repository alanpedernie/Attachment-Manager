import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderImagesTable,
  orderMessagesTable,
  quotationsTable,
  paymentsTable,
  usersTable,
} from "@workspace/db";

const router: IRouter = Router();

const ISP_ROLE = "international_sourcing_partner";

function requireIsp(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  if (req.user.role !== ISP_ROLE && req.user.role !== "admin") {
    res.status(403).json({ error: "Forbidden — ISP access only" });
    return false;
  }
  return true;
}

// GET /isp/orders — list orders assigned to this ISP
router.get("/isp/orders", async (req, res): Promise<void> => {
  if (!requireIsp(req, res)) return;

  const whereClause =
    req.user.role === "admin"
      ? undefined // admins see all
      : eq(ordersTable.ispId, req.user.id);

  const query = db
    .select({
      id: ordersTable.id,
      customerId: ordersTable.customerId,
      platform: ordersTable.platform,
      status: ordersTable.status,
      productName: ordersTable.productName,
      quantity: ordersTable.quantity,
      color: ordersTable.color,
      size: ordersTable.size,
      model: ordersTable.model,
      customerNotes: ordersTable.customerNotes,
      supplierName: ordersTable.supplierName,
      supplierLink: ordersTable.supplierLink,
      purchasedProductDetails: ordersTable.purchasedProductDetails,
      ispId: ordersTable.ispId,
      internalSourcingNotes: ordersTable.internalSourcingNotes,
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      imageCount: sql<number>`(SELECT COUNT(*) FROM order_images WHERE order_id = ${ordersTable.id})::int`,
      customerEmail: usersTable.email,
      customerName: sql<string | null>`CASE WHEN ${usersTable.firstName} IS NOT NULL THEN CONCAT(${usersTable.firstName}, ' ', COALESCE(${usersTable.lastName}, '')) ELSE NULL END`,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.customerId, usersTable.id));

  const orders = whereClause
    ? await query.where(whereClause).orderBy(sql`${ordersTable.updatedAt} DESC`)
    : await query.orderBy(sql`${ordersTable.updatedAt} DESC`);

  res.json(orders);
});

// GET /isp/orders/:id — full order detail (supplier info visible)
router.get("/isp/orders/:id", async (req, res): Promise<void> => {
  if (!requireIsp(req, res)) return;

  const orderId = parseInt(req.params.id, 10);
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const whereClause =
    req.user.role === "admin"
      ? eq(ordersTable.id, orderId)
      : and(eq(ordersTable.id, orderId), eq(ordersTable.ispId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found or not assigned to you" });
    return;
  }

  const [customer] = await db
    .select({ email: usersTable.email, firstName: usersTable.firstName, lastName: usersTable.lastName })
    .from(usersTable)
    .where(eq(usersTable.id, order.customerId));

  const images = await db
    .select()
    .from(orderImagesTable)
    .where(eq(orderImagesTable.orderId, orderId))
    .orderBy(orderImagesTable.createdAt);

  // ISPs see ALL messages (including internal)
  const messages = await db
    .select()
    .from(orderMessagesTable)
    .where(eq(orderMessagesTable.orderId, orderId))
    .orderBy(orderMessagesTable.createdAt);

  const [quotation] = await db
    .select()
    .from(quotationsTable)
    .where(eq(quotationsTable.orderId, orderId));

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.orderId, orderId));

  res.json({
    ...order,
    customer: customer ?? null,
    imageCount: images.length,
    images,
    messages,
    quotation: quotation ?? null,
    payment: payment ?? null,
  });
});

// PATCH /isp/orders/:id/sourcing — update supplier info and internal notes
router.patch("/isp/orders/:id/sourcing", async (req, res): Promise<void> => {
  if (!requireIsp(req, res)) return;

  const orderId = parseInt(req.params.id, 10);
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const { supplierName, supplierLink, purchasedProductDetails, internalSourcingNotes } = req.body as {
    supplierName?: string;
    supplierLink?: string;
    purchasedProductDetails?: string;
    internalSourcingNotes?: string;
  };

  const whereClause =
    req.user.role === "admin"
      ? eq(ordersTable.id, orderId)
      : and(eq(ordersTable.id, orderId), eq(ordersTable.ispId, req.user.id));

  const [order] = await db.select({ id: ordersTable.id }).from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found or not assigned to you" });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set({
      ...(supplierName !== undefined && { supplierName }),
      ...(supplierLink !== undefined && { supplierLink }),
      ...(purchasedProductDetails !== undefined && { purchasedProductDetails }),
      ...(internalSourcingNotes !== undefined && { internalSourcingNotes }),
      updatedAt: new Date(),
    })
    .where(eq(ordersTable.id, orderId))
    .returning();

  res.json(updated);
});

// POST /isp/orders/:id/messages — send a message in an order chat
// isInternal=true makes it invisible to the customer
router.post("/isp/orders/:id/messages", async (req, res): Promise<void> => {
  if (!requireIsp(req, res)) return;

  const orderId = parseInt(req.params.id, 10);
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const { content, isInternal = false } = req.body as { content: string; isInternal?: boolean };
  if (!content?.trim()) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const whereClause =
    req.user.role === "admin"
      ? eq(ordersTable.id, orderId)
      : and(eq(ordersTable.id, orderId), eq(ordersTable.ispId, req.user.id));

  const [order] = await db.select({ id: ordersTable.id }).from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found or not assigned to you" });
    return;
  }

  const senderName = req.user.firstName
    ? `${req.user.firstName} ${req.user.lastName ?? ""}`.trim()
    : req.user.email ?? req.user.id;

  const [message] = await db
    .insert(orderMessagesTable)
    .values({
      orderId,
      senderId: req.user.id,
      senderRole: "isp",
      senderName,
      content: content.trim(),
      isInternal: !!isInternal,
    })
    .returning();

  res.status(201).json(message);
});

export default router;
