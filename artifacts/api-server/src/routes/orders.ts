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
import { sendTrackedEmail } from '../lib/send-tracked-email.js';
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
  CancelOrderBody,
  CancelOrderParams,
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

  // Fire-and-forget admin notification
  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    sendTrackedEmail({
      to: adminEmail,
      subject: `New order #${order.id.toString().padStart(5,'0')} — ${order.productName ?? order.platform}`,
      html: `<p>A new sourcing request has been submitted.</p>
<p><strong>Order:</strong> #${order.id.toString().padStart(5,'0')}<br>
<strong>Product:</strong> ${order.productName ?? '—'}<br>
<strong>Platform:</strong> ${order.platform}<br>
<strong>Quantity:</strong> ${order.quantity}</p>
<p>Log in to review it: <a href="https://dalboiyofaido.com/admin/orders/${order.id}">View Order</a></p>`,
      context: 'order_submitted',
      orderId: order.id,
    }).catch(() => {});
  }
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
  const isIsp = req.user.role === "international_sourcing_partner";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : isIsp
    ? and(eq(ordersTable.id, params.data.id), eq(ordersTable.ispId, req.user.id))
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

  // Customers only see non-internal messages; admin and ISP see all
  const messagesWhere = (isAdmin || isIsp)
    ? eq(orderMessagesTable.orderId, order.id)
    : and(eq(orderMessagesTable.orderId, order.id), eq(orderMessagesTable.isInternal, false));

  const messages = await db
    .select()
    .from(orderMessagesTable)
    .where(messagesWhere)
    .orderBy(orderMessagesTable.createdAt);

  const [quotation] = await db
    .select()
    .from(quotationsTable)
    .where(eq(quotationsTable.orderId, order.id));

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.orderId, order.id));

  // Strip admin-only fields for non-admin, non-ISP users
  const responseOrder = (isAdmin || isIsp)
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

  const orderId = params.data.id;
  const customerId = req.user.id;

  console.log(`[accept-quotation] customer=${customerId} attempting to accept quotation for order=${orderId}`);

  // 1. Verify the order belongs to this customer
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.customerId, customerId)));

  if (!order) {
    console.warn(`[accept-quotation] order=${orderId} not found for customer=${customerId}`);
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // 2. Validate the order is in a state that allows acceptance
  if (order.status !== "quoted") {
    console.warn(`[accept-quotation] order=${orderId} is in status="${order.status}", expected "quoted"`);
    res.status(409).json({ error: `Cannot accept quotation: order is currently "${order.status}", must be "quoted".` });
    return;
  }

  // 3. Fetch the active quotation
  const [existingQuotation] = await db
    .select()
    .from(quotationsTable)
    .where(eq(quotationsTable.orderId, orderId));

  if (!existingQuotation) {
    console.warn(`[accept-quotation] no quotation found for order=${orderId}`);
    res.status(404).json({ error: "No quotation found for this order" });
    return;
  }

  const acceptedAt = new Date();

  // 4. Mark the quotation as accepted — record who accepted and when
  const [quotation] = await db
    .update(quotationsTable)
    .set({ status: "accepted", acceptedAt, acceptedBy: customerId })
    .where(eq(quotationsTable.orderId, orderId))
    .returning();

  console.log(`[accept-quotation] quotation=${quotation.id} marked accepted at=${acceptedAt.toISOString()} by=${customerId}`);

  // 5. Advance the order status to "accepted"
  const [updatedOrder] = await db
    .update(ordersTable)
    .set({ status: "accepted", updatedAt: acceptedAt })
    .where(eq(ordersTable.id, orderId))
    .returning();

  console.log(`[accept-quotation] order=${orderId} status updated: "${order.status}" → "${updatedOrder.status}"`);

  // 6. Verify the DB reflects the change
  const [verify] = await db
    .select({ status: ordersTable.status, quotationStatus: quotationsTable.status, acceptedAt: quotationsTable.acceptedAt })
    .from(ordersTable)
    .innerJoin(quotationsTable, eq(quotationsTable.orderId, ordersTable.id))
    .where(eq(ordersTable.id, orderId));

  console.log(`[accept-quotation] DB verification — order.status="${verify?.status}" quotation.status="${verify?.quotationStatus}" acceptedAt="${verify?.acceptedAt}"`);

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

  const orderId = params.data.id;
  const customerId = req.user.id;

  console.log(`[reject-quotation] customer=${customerId} rejecting quotation for order=${orderId}`);

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.customerId, customerId)));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (order.status !== "quoted") {
    res.status(409).json({ error: `Cannot reject quotation: order is currently "${order.status}", must be "quoted".` });
    return;
  }

  const [quotation] = await db
    .update(quotationsTable)
    .set({ status: "rejected" })
    .where(eq(quotationsTable.orderId, orderId))
    .returning();

  if (!quotation) {
    res.status(404).json({ error: "No quotation found for this order" });
    return;
  }

  const [updatedOrder] = await db
    .update(ordersTable)
    .set({ status: "rejected", updatedAt: new Date() })
    .where(eq(ordersTable.id, orderId))
    .returning();

  console.log(`[reject-quotation] order=${orderId} status updated: "${order.status}" → "${updatedOrder.status}"`);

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
  const isIsp = req.user.role === "international_sourcing_partner";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : isIsp
    ? and(eq(ordersTable.id, params.data.id), eq(ordersTable.ispId, req.user.id))
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id));

  const [order] = await db.select().from(ordersTable).where(whereClause);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Customers only see non-internal messages
  const msgWhere = (isAdmin || isIsp)
    ? eq(orderMessagesTable.orderId, params.data.id)
    : and(eq(orderMessagesTable.orderId, params.data.id), eq(orderMessagesTable.isInternal, false));

  const messages = await db
    .select()
    .from(orderMessagesTable)
    .where(msgWhere)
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
  const isIsp = req.user.role === "international_sourcing_partner";
  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : isIsp
    ? and(eq(ordersTable.id, params.data.id), eq(ordersTable.ispId, req.user.id))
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

  const senderRole = isAdmin ? "admin" : isIsp ? "isp" : "customer";

  const [message] = await db
    .insert(orderMessagesTable)
    .values({
      orderId: params.data.id,
      senderId: req.user.id,
      senderRole,
      senderName,
      content: parsed.data.content,
      isInternal: false, // messages via this route are always customer-visible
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

  const orderId = params.data.id;

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.customerId, req.user.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (order.status !== "accepted" && order.status !== "partial_payment") {
    res.status(409).json({ error: `Cannot submit payment: order status is "${order.status}"` });
    return;
  }

  // Delete any existing rejected payment so the customer can resubmit
  await db.delete(paymentsTable).where(and(
    eq(paymentsTable.orderId, orderId),
    eq(paymentsTable.status, "rejected")
  ));

  console.log(`[submit-payment] customer=${req.user.id} submitting ${parsed.data.currency} payment for order=${orderId} via ${parsed.data.paymentMethod}`);

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      orderId,
      currency: parsed.data.currency,
      paymentMethod: parsed.data.paymentMethod,
      transactionId: parsed.data.transactionId,
      screenshotPath: parsed.data.screenshotPath,
      amountSent: String(parsed.data.amountSent),
      senderPhone: parsed.data.senderPhone,
      senderName: parsed.data.senderName,
      paymentDate: new Date(parsed.data.paymentDate),
      recipientConfirmed: parsed.data.recipientConfirmed,
      status: "pending",
    })
    .returning();

  await db
    .update(ordersTable)
    .set({ status: "payment_submitted", updatedAt: new Date() })
    .where(eq(ordersTable.id, orderId));

  console.log(`[submit-payment] payment=${payment.id} created for order=${orderId}`);

  res.status(201).json(payment);
});

// POST /orders/:id/cancel
router.post("/orders/:id/cancel", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = CancelOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CancelOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const orderId = params.data.id;

  // Must own the order
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.customerId, req.user.id)));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Already cancelled / requested
  if (order.status === "cancelled" || order.status === "cancellation_requested") {
    res.status(409).json({ error: "Order is already cancelled or has a pending cancellation request." });
    return;
  }

  // Cannot cancel once payment confirmed or item purchased
  const locked = ["payment_verified", "ordered", "shipped", "delivered"];
  if (locked.includes(order.status)) {
    res.status(409).json({
      error: "This order can no longer be cancelled automatically. Please contact support.",
      code: "LOCKED",
    });
    return;
  }

  // If payment has been submitted, create a cancellation request instead of direct cancel
  const paymentSubmitted = ["payment_submitted", "partial_payment"].includes(order.status);
  const newStatus = paymentSubmitted ? "cancellation_requested" : "cancelled";
  const now = new Date();

  const [updated] = await db
    .update(ordersTable)
    .set({
      status: newStatus,
      cancelledAt: now,
      cancelledByUserId: req.user.id,
      cancellationReason: parsed.data.reason,
      cancellationNote: parsed.data.note ?? null,
      previousStatus: order.status,
      hadPaymentSubmitted: paymentSubmitted,
      updatedAt: now,
    })
    .where(eq(ordersTable.id, orderId))
    .returning();

  console.log(
    `[cancel-order] customer=${req.user.id} order=${orderId} ` +
    `${order.status} → ${newStatus} reason="${parsed.data.reason}"`
  );

  res.json({
    id: updated.id,
    status: updated.status,
    previousStatus: updated.previousStatus,
    cancellationReason: updated.cancellationReason,
    cancelledAt: updated.cancelledAt,
    requestOnly: paymentSubmitted,
  });
});

export default router;
