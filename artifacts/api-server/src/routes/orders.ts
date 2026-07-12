import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderImagesTable,
  orderMessagesTable,
  quotationsTable,
  paymentsTable,
} from "@workspace/db";
import {
  CreateOrderBody,
  AddOrderImageBody,
  AddOrderImageParams,
  DeleteOrderImageParams,
  GetOrderParams,
  AcceptQuotationParams,
  RejectQuotationParams,
  ListOrderMessagesParams,
  SendOrderMessageBody,
  SendOrderMessageParams,
  SubmitPaymentBody,
  SubmitPaymentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// GET /orders - list current customer's orders
router.get("/orders", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const orders = await db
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
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      imageCount: sql<number>`(SELECT COUNT(*) FROM order_images WHERE order_id = ${ordersTable.id})::int`,
    })
    .from(ordersTable)
    .where(eq(ordersTable.customerId, req.user.id))
    .orderBy(sql`${ordersTable.createdAt} DESC`);

  res.json(orders);
});

// POST /orders - create order
router.post("/orders", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .insert(ordersTable)
    .values({ ...parsed.data, customerId: req.user.id })
    .returning();

  res.status(201).json({ ...order, imageCount: 0 });
});

// GET /orders/:id - get order detail
router.get("/orders/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const images = await db
    .select()
    .from(orderImagesTable)
    .where(eq(orderImagesTable.orderId, order.id))
    .orderBy(orderImagesTable.createdAt);

  const messages = await db
    .select()
    .from(orderMessagesTable)
    .where(eq(orderMessagesTable.orderId, order.id))
    .orderBy(orderMessagesTable.createdAt);

  const [quotation] = await db
    .select()
    .from(quotationsTable)
    .where(eq(quotationsTable.orderId, order.id));

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.orderId, order.id));

  // Strip admin-only fields for non-admins
  const responseOrder = isAdmin
    ? order
    : {
        id: order.id,
        customerId: order.customerId,
        platform: order.platform,
        status: order.status,
        productName: order.productName,
        quantity: order.quantity,
        color: order.color,
        size: order.size,
        model: order.model,
        customerNotes: order.customerNotes,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };

  res.json({
    ...responseOrder,
    imageCount: images.length,
    images,
    messages,
    quotation: quotation ?? null,
    payment: payment ?? null,
  });
});

// POST /orders/:id/images - attach screenshot
router.post("/orders/:id/images", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = AddOrderImageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AddOrderImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Check image limit
  const [{ count }] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(orderImagesTable)
    .where(eq(orderImagesTable.orderId, params.data.id));

  if (count >= 8) {
    res.status(400).json({ error: "Maximum 8 screenshots per order" });
    return;
  }

  const [image] = await db
    .insert(orderImagesTable)
    .values({ orderId: params.data.id, objectPath: parsed.data.objectPath })
    .returning();

  res.status(201).json(image);
});

// DELETE /orders/:id/images/:imageId
router.delete("/orders/:id/images/:imageId", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = DeleteOrderImageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [deleted] = await db
    .delete(orderImagesTable)
    .where(
      and(
        eq(orderImagesTable.id, params.data.imageId),
        eq(orderImagesTable.orderId, params.data.id),
      ),
    )
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Image not found" });
    return;
  }

  res.sendStatus(204);
});

// PATCH /orders/:id/quotation/accept
router.patch("/orders/:id/quotation/accept", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = AcceptQuotationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [quotation] = await db
    .update(quotationsTable)
    .set({ status: "accepted" })
    .where(eq(quotationsTable.orderId, params.data.id))
    .returning();

  if (!quotation) {
    res.status(404).json({ error: "No quotation found for this order" });
    return;
  }

  await db
    .update(ordersTable)
    .set({ status: "accepted" })
    .where(eq(ordersTable.id, params.data.id));

  res.json(quotation);
});

// PATCH /orders/:id/quotation/reject
router.patch("/orders/:id/quotation/reject", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = RejectQuotationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [quotation] = await db
    .update(quotationsTable)
    .set({ status: "rejected" })
    .where(eq(quotationsTable.orderId, params.data.id))
    .returning();

  if (!quotation) {
    res.status(404).json({ error: "No quotation found for this order" });
    return;
  }

  await db
    .update(ordersTable)
    .set({ status: "rejected" })
    .where(eq(ordersTable.id, params.data.id));

  res.json(quotation);
});

// GET /orders/:id/messages
router.get("/orders/:id/messages", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = ListOrderMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const messages = await db
    .select()
    .from(orderMessagesTable)
    .where(eq(orderMessagesTable.orderId, params.data.id))
    .orderBy(orderMessagesTable.createdAt);

  res.json(messages);
});

// POST /orders/:id/messages
router.post("/orders/:id/messages", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = SendOrderMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SendOrderMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Update order status to info_requested when admin sends a message
  if (isAdmin && order.status === "pending_review") {
    await db
      .update(ordersTable)
      .set({ status: "info_requested" })
      .where(eq(ordersTable.id, params.data.id));
  }

  const senderName = req.user.firstName
    ? `${req.user.firstName} ${req.user.lastName ?? ""}`.trim()
    : req.user.email ?? req.user.id;

  const [message] = await db
    .insert(orderMessagesTable)
    .values({
      orderId: params.data.id,
      senderId: req.user.id,
      senderRole: isAdmin ? "admin" : "customer",
      senderName,
      content: parsed.data.content,
    })
    .returning();

  res.status(201).json(message);
});

// POST /orders/:id/payment
router.post("/orders/:id/payment", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = SubmitPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SubmitPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      orderId: params.data.id,
      transactionId: parsed.data.transactionId,
      screenshotPath: parsed.data.screenshotPath,
    })
    .returning();

  await db
    .update(ordersTable)
    .set({ status: "payment_submitted" })
    .where(eq(ordersTable.id, params.data.id));

  res.status(201).json(payment);
});

export default router;
