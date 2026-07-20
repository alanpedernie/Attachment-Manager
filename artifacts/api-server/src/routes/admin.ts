import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderImagesTable,
  orderMessagesTable,
  quotationsTable,
  paymentsTable,
  usersTable,
  emailFailuresTable,
  agentApplicationsTable,
  agentProfilesTable,
} from "@workspace/db";
import { sendTrackedEmail } from '../lib/send-tracked-email.js';
import {
  ListAllOrdersQueryParams,
  AdminGetOrderParams,
  AdminUpdateOrderParams,
  AdminUpdateOrderBody,
  CreateQuotationParams,
  CreateQuotationBody,
  VerifyPaymentParams,
  RejectPaymentParams,
  UpdateUserRoleBody,
  MarkPartialPaymentBody,
  ReopenOrderParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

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

async function getOrderWithCustomer(orderId: number) {
  const [order] = await db
    .select({
      id: ordersTable.id,
      customerId: ordersTable.customerId,
      ref: ordersTable.ref,
      customerPhone: ordersTable.customerPhone,
      customerCity: ordersTable.customerCity,
      linkedUserId: ordersTable.linkedUserId,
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
      foundProduct: ordersTable.foundProduct,
      finalPrice: ordersTable.finalPrice,
      availability: ordersTable.availability,
      leadTime: ordersTable.leadTime,
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      imageCount: sql<number>`(SELECT COUNT(*) FROM order_images WHERE order_id = ${ordersTable.id})::int`,
      productId: ordersTable.productId,
      productSlug: ordersTable.productSlug,
      guestCustomerPhone: ordersTable.customerPhone,
      guestCustomerEmail: ordersTable.customerEmail,
      preferredContact: ordersTable.preferredContact,
      customerEmail: sql<string | null>`COALESCE(${usersTable.email}, ${ordersTable.customerEmail})`,
      customerName: sql<string | null>`CASE WHEN ${usersTable.firstName} IS NOT NULL THEN CONCAT(${usersTable.firstName}, ' ', COALESCE(${usersTable.lastName}, '')) ELSE ${ordersTable.customerName} END`,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
    .where(eq(ordersTable.id, orderId));
  return order;
}

// GET /admin/orders
router.get("/admin/orders", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const qParams = ListAllOrdersQueryParams.safeParse(req.query);
  if (!qParams.success) {
    res.status(400).json({ error: qParams.error.message });
    return;
  }

  let query = db
    .select({
      id: ordersTable.id,
      customerId: ordersTable.customerId,
      ref: ordersTable.ref,
      customerPhone: ordersTable.customerPhone,
      customerCity: ordersTable.customerCity,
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
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      imageCount: sql<number>`(SELECT COUNT(*) FROM order_images WHERE order_id = ${ordersTable.id})::int`,
      customerEmail: usersTable.email,
      customerName: sql<string | null>`CASE WHEN ${usersTable.firstName} IS NOT NULL THEN CONCAT(${usersTable.firstName}, ' ', COALESCE(${usersTable.lastName}, '')) ELSE ${ordersTable.customerName} END`,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
    .$dynamic();

  const conditions = [];
  if (qParams.data.status) {
    conditions.push(eq(ordersTable.status, qParams.data.status));
  }
  if (qParams.data.platform) {
    conditions.push(eq(ordersTable.platform, qParams.data.platform));
  }

  if (conditions.length > 0) {
    const { and } = await import("drizzle-orm");
    query = query.where(and(...conditions) as any);
  }

  const orders = await query.orderBy(sql`${ordersTable.createdAt} DESC`);
  res.json(orders);
});

// GET /admin/orders/:id
router.get("/admin/orders/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = AdminGetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const order = await getOrderWithCustomer(params.data.id);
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

  res.json({
    ...order,
    images,
    messages,
    quotation: quotation ?? null,
    payment: payment ?? null,
  });
});

// PATCH /admin/orders/:id
router.patch("/admin/orders/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = AdminUpdateOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AdminUpdateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.supplierName !== undefined) updateData.supplierName = parsed.data.supplierName;
  if (parsed.data.supplierLink !== undefined) updateData.supplierLink = parsed.data.supplierLink;
  if (parsed.data.purchasedProductDetails !== undefined)
    updateData.purchasedProductDetails = parsed.data.purchasedProductDetails;
  if (parsed.data.foundProduct !== undefined) updateData.foundProduct = parsed.data.foundProduct;
  if (parsed.data.finalPrice !== undefined) updateData.finalPrice = parsed.data.finalPrice;
  if (parsed.data.availability !== undefined) updateData.availability = parsed.data.availability;
  if (parsed.data.leadTime !== undefined) updateData.leadTime = parsed.data.leadTime;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set(updateData)
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const order = await getOrderWithCustomer(params.data.id);
  res.json(order);

  // Fire-and-forget customer notification on key status changes
  const newStatus = parsed.data.status;
  const prevStatus = existing.status;
  if (newStatus && newStatus !== prevStatus) {
    const STATUS_EMAIL_CONFIG: Record<string, { subjectSo: string; subjectEn: string; bodySo: string; bodyEn: string }> = {
      ordered: {
        subjectSo: 'Alaabta laga iibsaday', subjectEn: 'Product purchased',
        bodySo: 'Alaabta dalabkaaga laga iibsaday. Hadda dareyno ayaa u diyaarinayaa.',
        bodyEn: 'Your product has been purchased. The supplier is now preparing your order.',
      },
      supplier_preparing: {
        subjectSo: 'Dareyno u diyaarinayaa alaabta', subjectEn: 'Supplier preparing your order',
        bodySo: 'Dareyno ayaa hadda u diyaarinaya alaabta dalabkaaga.',
        bodyEn: 'The supplier is preparing your order for shipment.',
      },
      inspection: {
        subjectSo: 'Baaritaan la socda', subjectEn: 'Order under inspection',
        bodySo: 'Alaabta dalabkaaga waxaa la baarayo tayada ka hor inta aan la dirin.',
        bodyEn: 'Your order is currently under quality inspection before shipping.',
      },
      shipped: {
        subjectSo: 'Alaabta la diray', subjectEn: 'Order shipped',
        bodySo: 'Alaabta dalabkaaga la diray. Waxay socotaa adiga.',
        bodyEn: 'Your order has been shipped and is on its way to you.',
      },
      in_transit: {
        subjectSo: 'Alaabta socota', subjectEn: 'Order in transit',
        bodySo: 'Alaabta dalabkaaga ayaa socota. Waxay u socotaa Hargeysa.',
        bodyEn: 'Your order is now in transit and on its way to Hargeisa.',
      },
      arrived: {
        subjectSo: 'Alaabta waxay gaadhay Hargeysa', subjectEn: 'Order arrived in Hargeisa',
        bodySo: 'Warka fiican! Alaabta dalabkaaga waxay gaadhay Hargeysa. Gaadsiinta ayaa xiga — waxaan kula soo xiriiri doonaa.',
        bodyEn: 'Great news! Your order has arrived in Hargeisa. We will arrange delivery and contact you shortly.',
      },
      customs: {
        subjectSo: 'Kastam', subjectEn: 'Order at customs',
        bodySo: 'Alaabta dalabkaaga waxay maraysaa kastam. Waad u sabiraysaa fadlan.',
        bodyEn: 'Your order is currently going through customs clearance.',
      },
      out_for_delivery: {
        subjectSo: 'Alaabta waxaa gaadhsiinaya', subjectEn: 'Out for delivery',
        bodySo: 'Alaabta dalabkaaga ayaa hada la gaadhsiinayaa. Aamusnaanshaha.',
        bodyEn: 'Your order is out for delivery today. Please be available to receive it.',
      },
      delivered: {
        subjectSo: 'Alaabta la gaarsiyay — Dalabka la dhameeyay', subjectEn: 'Order delivered',
        bodySo: 'Alaabta dalabkaaga si guul leh ayaa loo gaarsiyay. Mahadsanid adigoo adeegsanaya Dalbo iyo Faa\'iido.',
        bodyEn: 'Your order has been successfully delivered. Thank you for using Dalbo iyo Faa\'iido!',
      },
    };

    const cfg = STATUS_EMAIL_CONFIG[newStatus];
    if (cfg) {
      const [customerRow] = await db
        .select({ email: usersTable.email, firstName: usersTable.firstName })
        .from(ordersTable)
        .innerJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
        .where(eq(ordersTable.id, params.data.id));

      if (customerRow?.email) {
        const orderRef = `#${params.data.id.toString().padStart(5, '0')}`;
        sendTrackedEmail({
          to: customerRow.email,
          subject: `${cfg.subjectSo} — ${cfg.subjectEn} (Order ${orderRef})`,
          html: `<p>Salaan ${customerRow.firstName ?? ''},</p>
<p>${cfg.bodySo}</p>
<p>${cfg.bodyEn}</p>
<p><a href="https://dalboiyofaido.com/orders/${params.data.id}">Fiiri Dalabkaaga — View Order ${orderRef}</a></p>
<p>Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido</p>`,
          context: `order_status_${newStatus}`,
          orderId: params.data.id,
        }).catch(() => {});
      }
    }
  }
});

// POST /admin/orders/:id/quotation
router.post("/admin/orders/:id/quotation", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = CreateQuotationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateQuotationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // Delete existing quotation if any
  await db.delete(quotationsTable).where(eq(quotationsTable.orderId, params.data.id));

  const [quotation] = await db
    .insert(quotationsTable)
    .values({
      orderId: params.data.id,
      productPrice: String(parsed.data.productPrice),
      localDelivery: String(parsed.data.localDelivery),
      shippingEstimate: String(parsed.data.shippingEstimate),
      serviceFee: String(parsed.data.serviceFee),
      otherCharges: parsed.data.otherCharges != null ? String(parsed.data.otherCharges) : null,
      totalPrice: String(parsed.data.totalPrice),
      notes: parsed.data.notes ?? null,
    })
    .returning();

  await db
    .update(ordersTable)
    .set({ status: "quoted" })
    .where(eq(ordersTable.id, params.data.id));

  res.status(201).json(quotation);

  // Fire-and-forget customer notification
  const [customerRow] = await db.select({ email: usersTable.email, firstName: usersTable.firstName })
    .from(ordersTable)
    .innerJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
    .where(eq(ordersTable.id, params.data.id));

  if (customerRow?.email) {
    const total = parsed.data.totalPrice;
    sendTrackedEmail({
      to: customerRow.email,
      subject: `Qiimaha dalabkaaga la diyaariyay — Quote ready for order #${params.data.id.toString().padStart(5,'0')}`,
      html: `<p>Salaan ${customerRow.firstName ?? ''},</p>
<p>Qiimaha dalabkaaga la diyaariyay. Fadlan gal si aad u aragtid oo u oggolaatid ama diidasid.</p>
<p>Your quote is ready. Please log in to review and approve or decline it.</p>
<p><strong>Wadarta guud / Total: ${Number(total).toFixed(2)}</strong></p>
<p><a href="https://dalboiyofaido.com/orders/${params.data.id}">Fiiri Dalabka — View Order</a></p>
<p>Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido</p>`,
      context: 'quote_ready',
      orderId: params.data.id,
    }).catch(() => {});
  }
});

// PATCH /admin/orders/:id/payment/verify — confirm full payment
router.patch("/admin/orders/:id/payment/verify", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = VerifyPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const now = new Date();
  const [payment] = await db
    .update(paymentsTable)
    .set({ status: "confirmed", verifiedBy: req.user!.id, verifiedAt: now })
    .where(eq(paymentsTable.orderId, params.data.id))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  console.log(`[verify-payment] admin=${req.user!.id} confirmed payment=${payment.id} for order=${params.data.id} currency=${payment.currency} amount=${payment.amountSent}`);

  await db
    .update(ordersTable)
    .set({ status: "payment_verified", updatedAt: now })
    .where(eq(ordersTable.id, params.data.id));

  res.json(payment);

  // Customer notification: payment confirmed
  const [verifyCustomer] = await db
    .select({ email: usersTable.email, firstName: usersTable.firstName })
    .from(ordersTable)
    .innerJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
    .where(eq(ordersTable.id, params.data.id));

  if (verifyCustomer?.email) {
    const orderRef = `#${params.data.id.toString().padStart(5, '0')}`;
    sendTrackedEmail({
      to: verifyCustomer.email,
      subject: `Lacag-bixintii la xaqiijiyay — Payment confirmed (${orderRef})`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
<div style="background:#059669;padding:24px 32px;border-radius:12px 12px 0 0">
  <h1 style="color:#fff;margin:0;font-size:20px">✅ Lacag-bixintii la xaqiijiyay!</h1>
  <p style="color:#d1fae5;margin:4px 0 0;font-size:13px">Payment confirmed — ${orderRef}</p>
</div>
<div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
  <p style="color:#374151">Lacag-bixintaada si guul leh ayaa loo xaqiijiyay! Dalabkaaga hadda waxaan bilaabi doonaa.<br>
  <em>Your payment has been confirmed! We will now begin processing and sourcing your order.</em></p>
  <table cellpadding="6" style="border-collapse:collapse;width:100%;margin:16px 0;background:#f9fafb;border-radius:8px">
    <tr><td style="color:#6b7280;width:130px;padding:8px 10px">Order Ref</td><td style="font-weight:bold;padding:8px 10px">${orderRef}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Amount</td><td style="padding:8px 10px">${payment.amountSent} ${payment.currency}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Status</td><td style="color:#059669;font-weight:bold;padding:8px 10px">Payment Confirmed ✓</td></tr>
  </table>
  <p style="margin-top:20px">
    <a href="https://dalboiyofaido.com/orders/${params.data.id}" style="background:#1e3a5f;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Fiiri Dalabkaaga — View Order</a>
  </p>
  <p style="color:#6b7280;font-size:13px;margin-top:24px;border-top:1px solid #f3f4f6;padding-top:16px">
    Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido &middot; <a href="https://dalboiyofaido.com">dalboiyofaido.com</a>
  </p>
</div>
</div>`,
      context: 'payment_verified_customer',
      orderId: params.data.id,
    }).catch(() => {});
  }
});

// PATCH /admin/orders/:id/payment/partial — mark as partial payment with remaining balance
router.patch("/admin/orders/:id/payment/partial", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = VerifyPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // MarkPartialPaymentBody is already imported at the top of the file
  const body = MarkPartialPaymentBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "remainingBalance must be a positive number" });
    return;
  }

  const now = new Date();
  const [payment] = await db
    .update(paymentsTable)
    .set({
      status: "partial",
      remainingBalance: String(body.data.remainingBalance),
      verifiedBy: req.user!.id,
      verifiedAt: now,
    })
    .where(eq(paymentsTable.orderId, params.data.id))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  console.log(`[partial-payment] admin=${req.user!.id} marked payment=${payment.id} as partial for order=${params.data.id} remaining=${body.data.remainingBalance}`);

  await db
    .update(ordersTable)
    .set({ status: "partial_payment", updatedAt: now })
    .where(eq(ordersTable.id, params.data.id));

  res.json(payment);
});

// PATCH /admin/orders/:id/payment/reject
router.patch("/admin/orders/:id/payment/reject", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = RejectPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const now = new Date();
  const [payment] = await db
    .update(paymentsTable)
    .set({ status: "rejected", verifiedBy: req.user!.id, verifiedAt: now })
    .where(eq(paymentsTable.orderId, params.data.id))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  console.log(`[reject-payment] admin=${req.user!.id} rejected payment=${payment.id} for order=${params.data.id}`);

  // Reset order to "accepted" so the customer can resubmit
  await db
    .update(ordersTable)
    .set({ status: "accepted", updatedAt: now })
    .where(eq(ordersTable.id, params.data.id));

  res.json(payment);
});

// GET /admin/users — list all users with order counts
router.get("/admin/users", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const users = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      orderCount: sql<number>`(SELECT COUNT(*) FROM orders WHERE customer_id = "users"."id")::int`,
    })
    .from(usersTable)
    .orderBy(usersTable.createdAt);

  res.json(users);
});

// POST /admin/users/:id/reset-password — generate a temporary password via Supabase Admin API
const SUPABASE_PROJECT_REF_ADMIN = 'ejmjrlmgbjbtcgsmdywp';
router.post("/admin/users/:id/reset-password", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const targetId = req.params.id;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  // Generate a human-readable temporary password
  const words = ["Blue","Fast","Strong","Bright","Clear","River","Stone","Cloud","Star","Green"];
  const a = words[Math.floor(Math.random() * 5)];
  const b = words[5 + Math.floor(Math.random() * 5)];
  const n = 1000 + Math.floor(Math.random() * 9000);
  const tempPassword = `${a}${b}${n}!`;

  const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!serviceKey) {
    res.status(500).json({ error: "Server misconfiguration: missing service role key." });
    return;
  }

  const resp = await fetch(
    `https://${SUPABASE_PROJECT_REF_ADMIN}.supabase.co/auth/v1/admin/users/${targetId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: tempPassword }),
    },
  );

  if (!resp.ok) {
    const body = await resp.json().catch(() => ({})) as Record<string, unknown>;
    const msg = typeof body["msg"] === "string" ? body["msg"] : "Failed to reset password.";
    res.status(500).json({ error: msg });
    return;
  }

  res.json({ tempPassword, email: user.email });
});

// PATCH /admin/users/:id/role — promote or demote a user
router.patch("/admin/users/:id/role", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const targetId = req.params.id;

  // Prevent self-demotion
  if (targetId === req.user!.id) {
    res.status(400).json({ error: "You cannot change your own role." });
    return;
  }

  const body = UpdateUserRoleBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid role. Must be 'admin' or 'customer'." });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ role: body.data.role, updatedAt: new Date() })
    .where(eq(usersTable.id, targetId))
    .returning({
      id: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      orderCount: sql<number>`(SELECT COUNT(*) FROM orders WHERE customer_id = "users"."id")::int`,
    });

  if (!updated) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  res.json(updated);
});

// PATCH /admin/orders/:id/reopen — restore a cancelled/cancellation_requested order
router.patch("/admin/orders/:id/reopen", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = ReopenOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (order.status !== "cancelled" && order.status !== "cancellation_requested") {
    res.status(409).json({ error: `Order is not cancelled (status: "${order.status}")` });
    return;
  }

  // Restore to previousStatus, or fall back to "pending_review"
  const restoredStatus = order.previousStatus || "pending_review";
  const now = new Date();

  const [updated] = await db
    .update(ordersTable)
    .set({
      status: restoredStatus,
      cancelledAt: null,
      cancelledByUserId: null,
      cancellationReason: null,
      cancellationNote: null,
      previousStatus: null,
      hadPaymentSubmitted: null,
      updatedAt: now,
    })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  console.log(
    `[reopen-order] admin=${req.user!.id} order=${params.data.id} ` +
    `"${order.status}" → "${restoredStatus}"`
  );

  res.json({ id: updated.id, status: updated.status, updatedAt: updated.updatedAt });
});

// GET /admin/email-failures
router.get("/admin/email-failures", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const failures = await db.select().from(emailFailuresTable).orderBy(desc(emailFailuresTable.createdAt)).limit(limit);
  res.json({ failures, total: failures.length });
});

// GET /admin/dashboard
router.get("/admin/dashboard", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const [totals] = await db
    .select({
      totalOrders: sql<number>`COUNT(*)::int`,
      pendingReview: sql<number>`SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END)::int`,
      infoRequested: sql<number>`SUM(CASE WHEN status = 'info_requested' THEN 1 ELSE 0 END)::int`,
      quoted: sql<number>`SUM(CASE WHEN status = 'quoted' THEN 1 ELSE 0 END)::int`,
      paymentPending: sql<number>`SUM(CASE WHEN status IN ('accepted', 'payment_submitted') THEN 1 ELSE 0 END)::int`,
      completed: sql<number>`SUM(CASE WHEN status IN ('payment_verified', 'ordered', 'shipped', 'delivered') THEN 1 ELSE 0 END)::int`,
      rejected: sql<number>`SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END)::int`,
    })
    .from(ordersTable);

  const platformCounts = await db
    .select({
      platform: ordersTable.platform,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(ordersTable)
    .groupBy(ordersTable.platform)
    .orderBy(sql`COUNT(*) DESC`);

  const recentOrders = await db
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
      createdAt: ordersTable.createdAt,
      updatedAt: ordersTable.updatedAt,
      imageCount: sql<number>`(SELECT COUNT(*) FROM order_images WHERE order_id = ${ordersTable.id})::int`,
      customerEmail: usersTable.email,
      customerName: sql<string | null>`CASE WHEN ${usersTable.firstName} IS NOT NULL THEN CONCAT(${usersTable.firstName}, ' ', COALESCE(${usersTable.lastName}, '')) ELSE NULL END`,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.customerId, usersTable.id))
    .orderBy(sql`${ordersTable.createdAt} DESC`)
    .limit(10);

  // Entity counts for overview cards
  const [userCounts] = await db
    .select({
      totalCustomers: sql<number>`SUM(CASE WHEN role = 'customer' THEN 1 ELSE 0 END)::int`,
      totalAdmins: sql<number>`SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END)::int`,
    })
    .from(usersTable);

  const [agentCounts] = await db
    .select({
      totalAgents: sql<number>`COUNT(*)::int`,
      activeAgents: sql<number>`SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END)::int`,
    })
    .from(agentProfilesTable);

  const [applicationCounts] = await db
    .select({
      pendingApplications: sql<number>`SUM(CASE WHEN status IN ('pending', 'more_info_required') THEN 1 ELSE 0 END)::int`,
      totalApplications: sql<number>`COUNT(*)::int`,
    })
    .from(agentApplicationsTable);

  const [paymentCounts] = await db
    .select({
      pendingPayments: sql<number>`SUM(CASE WHEN status IN ('pending', 'under_review') THEN 1 ELSE 0 END)::int`,
    })
    .from(paymentsTable);

  const [emailFailCount] = await db
    .select({ total: sql<number>`COUNT(*)::int` })
    .from(emailFailuresTable);

  // Stale orders: unchanged for >3 days and not in a terminal status
  const STALE_DAYS = 3;
  const [staleCounts] = await db
    .select({
      staleOrders: sql<number>`SUM(CASE WHEN updated_at < NOW() - INTERVAL '${sql.raw(String(STALE_DAYS))} days' AND status NOT IN ('delivered', 'cancelled', 'rejected') THEN 1 ELSE 0 END)::int`,
    })
    .from(ordersTable);

  res.json({
    ...(totals ?? {
      totalOrders: 0,
      pendingReview: 0,
      infoRequested: 0,
      quoted: 0,
      paymentPending: 0,
      completed: 0,
      rejected: 0,
    }),
    totalCustomers: userCounts?.totalCustomers ?? 0,
    totalAgents: agentCounts?.totalAgents ?? 0,
    activeAgents: agentCounts?.activeAgents ?? 0,
    pendingApplications: applicationCounts?.pendingApplications ?? 0,
    pendingPayments: paymentCounts?.pendingPayments ?? 0,
    emailFailures: emailFailCount?.total ?? 0,
    staleOrders: staleCounts?.staleOrders ?? 0,
    staleDays: STALE_DAYS,
    platforms: platformCounts,
    recentOrders,
  });
});

// GET /admin/isp-users — list all users with ISP role (for assignment dropdowns)
router.get("/admin/isp-users", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const isps = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      role: usersTable.role,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "international_sourcing_partner"))
    .orderBy(usersTable.firstName);

  res.json(isps);
});

// PATCH /admin/orders/:id/assign-isp — assign or unassign an ISP to an order
router.patch("/admin/orders/:id/assign-isp", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const orderId = parseInt(req.params.id, 10);
  if (isNaN(orderId)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const { ispId } = req.body as { ispId: string | null };

  const [order] = await db
    .select({ id: ordersTable.id })
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (ispId !== null && ispId !== undefined) {
    // Validate the user has ISP role
    const [ispUser] = await db
      .select({ id: usersTable.id, role: usersTable.role })
      .from(usersTable)
      .where(eq(usersTable.id, ispId));

    if (!ispUser || ispUser.role !== "international_sourcing_partner") {
      res.status(400).json({ error: "User is not an International Sourcing Partner" });
      return;
    }
  }

  const [updated] = await db
    .update(ordersTable)
    .set({ ispId: ispId ?? null, updatedAt: new Date() })
    .where(eq(ordersTable.id, orderId))
    .returning({ id: ordersTable.id, ispId: ordersTable.ispId });

  console.log(`[assign-isp] order=${orderId} ispId=${ispId ?? "null"} by admin=${req.user.id}`);
  res.json(updated);
});

export default router;
