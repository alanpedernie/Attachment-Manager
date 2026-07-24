import { Readable } from "stream";
import { Router, type IRouter } from "express";
import { eq, and, or, sql, isNull } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderImagesTable,
  orderMessagesTable,
  quotationsTable,
  paymentsTable,
  agentProfilesTable,
  usersTable,
} from "@workspace/db";
import { sendTrackedEmail } from '../lib/send-tracked-email.js';
import { ObjectStorageService } from "../lib/objectStorage.js";
import { z } from "zod";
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
const objectStorageService = new ObjectStorageService();

function makeRef(id: number) {
  return `DYF-${id.toString().padStart(4, "0")}`;
}

// ─── Public: presigned upload URL for guest image submissions ─────────────────

router.post("/orders/upload-url", async (req, res) => {
  try {
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    req.log.error({ err }, "orders upload-url error");
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

// ─── Authenticated: simplified image-upload order (no personal details needed) ─

router.post("/orders/image-request", async (req: any, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });

  const schema = z.object({
    customerNotes: z.string().max(1000).optional(),
    objectPaths: z.array(z.string()).min(1).max(10),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
  }

  const { customerNotes, objectPaths } = parsed.data;

  try {
    // Look up the user's full profile to get phone (not in JWT/session)
    const [userProfile] = await db
      .select({ phone: usersTable.phone, firstName: usersTable.firstName, lastName: usersTable.lastName })
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id));

    const customerName = [userProfile?.firstName, userProfile?.lastName].filter(Boolean).join(" ") || null;
    const customerPhone = userProfile?.phone || null;
    const customerEmail = req.user.email || null;

    // Create the order linked to the user account
    const [order] = await db
      .insert(ordersTable)
      .values({
        platform: "image",
        customerId: req.user.id,
        customerName,
        customerPhone,
        customerEmail,
        customerNotes: customerNotes || null,
        quantity: 1,
        status: "pending_review",
      })
      .returning();

    const ref = makeRef(order.id);
    await db.update(ordersTable).set({ ref }).where(eq(ordersTable.id, order.id));

    // Attach uploaded images + set ACL owner so the customer can access them
    if (objectPaths.length > 0) {
      await db.insert(orderImagesTable).values(
        objectPaths.map((p) => ({ orderId: order.id, objectPath: p, uploadedBy: "customer" }))
      );
      // Fire-and-forget: tag each object with the owner so the ACL check passes directly.
      // Even if this fails, the DB-fallback in GET /storage/objects/* covers access.
      for (const p of objectPaths) {
        objectStorageService.trySetObjectEntityAclPolicy(p, {
          owner: req.user.id,
          visibility: "private",
        }).catch(() => {});
      }
    }

    // Notify admin (fire-and-forget)
    const adminEmail = process.env.SMTP_ADMIN_EMAIL;
    if (adminEmail) {
      (async () => {
        const imageUrls: string[] = [];
        for (const p of objectPaths.slice(0, 5)) {
          try {
            const signedUrl = await objectStorageService.getSignedDownloadUrl(p);
            imageUrls.push(signedUrl);
          } catch { /* non-fatal */ }
        }

        const waDigits = customerPhone?.replace(/\D/g, "") || "";
        const imagesHtml = imageUrls.length > 0
          ? `<div style="margin:16px 0">
  <p style="font-size:12px;color:#666;margin-bottom:8px">${imageUrls.length} image${imageUrls.length > 1 ? "s" : ""} uploaded:</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px">
    ${imageUrls.map(u =>
      `<a href="${u}" target="_blank"><img src="${u}" alt="customer upload" style="width:160px;height:160px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb"/></a>`
    ).join("\n    ")}
  </div>
</div>`
          : "";

        await sendTrackedEmail({
          to: adminEmail,
          subject: `🖼️ New image request ${ref}${customerName ? ` — ${customerName}` : ""}`,
          html: `<h2 style="margin:0 0 16px;font-size:18px">New Image Sourcing Request (Logged-in Customer)</h2>
<table cellpadding="7" style="border-collapse:collapse;width:100%;max-width:520px;font-size:14px">
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;width:160px;vertical-align:top;padding:8px 0">Reference</td>
    <td style="font-weight:bold">${ref}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Customer</td>
    <td>${customerName || '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Email</td>
    <td>${customerEmail ? `<a href="mailto:${customerEmail}">${customerEmail}</a>` : '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Phone</td>
    <td>${customerPhone
      ? `${customerPhone}${waDigits ? ` &nbsp;<a href="https://wa.me/${waDigits}" style="color:#25D366;font-weight:600">WhatsApp ↗</a>` : ""}`
      : '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  ${customerNotes ? `<tr>
    <td style="color:#666;vertical-align:top;padding:8px 0">Notes</td>
    <td style="white-space:pre-wrap">${customerNotes}</td>
  </tr>` : ""}
</table>
${imagesHtml}
<p style="margin-top:20px">
  <a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">View Request →</a>
</p>`,
          context: "image_request_submitted",
          orderId: order.id,
        }).catch(() => {});
      })();
    }

    // Confirm to customer (fire-and-forget)
    if (customerEmail) {
      const appBase = process.env.APP_BASE_URL || "https://dalboiyofaido.com";
      sendTrackedEmail({
        to: customerEmail,
        subject: `Codsigaagu waa la helay — Request received (${ref})`,
        html: `<div style="font-family:sans-serif;max-width:540px;margin:0 auto;padding:24px">
<h2 style="margin:0 0 8px;font-size:20px;color:#1e2d5a">✅ Codsigaagu waa la helay!</h2>
<p style="margin:0 0 4px;color:#444;font-size:14px">Your image request has been received.</p>
<p style="margin:0 0 20px;color:#888;font-size:13px">Waxaan kula soo xiriirnaa si dhakhso ah — We'll be in touch shortly.</p>
<table cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;width:100%;max-width:460px;font-size:14px;border-collapse:collapse">
  <tr style="background:#f9fafb">
    <td style="padding:10px 16px;color:#666;width:140px;border-bottom:1px solid #f0f0f0">Reference</td>
    <td style="padding:10px 16px;font-weight:bold;color:#1e2d5a;border-bottom:1px solid #f0f0f0">${ref}</td>
  </tr>
  <tr>
    <td style="padding:10px 16px;color:#666">Status</td>
    <td style="padding:10px 16px;color:#444">Request received — Codsi la helay</td>
  </tr>
</table>
<p style="margin:20px 0 8px">
  <a href="${appBase}/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">View My Request →</a>
</p>
<p style="margin:16px 0 0;font-size:12px;color:#aaa">Dalbo iyo Faa'iido — dalboiyofaido.com</p>
</div>`,
        context: "image_request_submitted",
        orderId: order.id,
      }).catch(() => {});
    }

    res.json({ success: true, ref, id: order.id });
  } catch (err) {
    req.log.error({ err }, "image-request submit error");
    res.status(500).json({ error: "Failed to submit request" });
  }
});

// ─── Public: track order by ref (no auth) ─────────────────────────────────────

router.get("/orders/track/:ref", async (req, res) => {
  const { ref } = req.params;

  try {
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.ref, ref.toUpperCase()));

    if (!order) return res.status(404).json({ error: "Not found" });

    // ISP-uploaded product photos for tracking page
    const ispFiles = await db
      .select({ id: orderImagesTable.id, objectPath: orderImagesTable.objectPath })
      .from(orderImagesTable)
      .where(and(
        eq(orderImagesTable.orderId, order.id),
        eq(orderImagesTable.uploadedBy, "isp")
      ));

    const messages = await db
      .select()
      .from(orderMessagesTable)
      .where(and(
        eq(orderMessagesTable.orderId, order.id),
        eq(orderMessagesTable.isInternal, false)
      ))
      .orderBy(orderMessagesTable.createdAt);

    // Fetch assigned agent info for customer display
    let agent: { name: string | null; phone: string | null } | null = null;
    if (order.assistedByAgentId) {
      const [agentRow] = await db
        .select({ fullName: agentProfilesTable.fullName, phoneE164: agentProfilesTable.phoneE164 })
        .from(agentProfilesTable)
        .where(eq(agentProfilesTable.id, order.assistedByAgentId));
      if (agentRow) {
        agent = { name: agentRow.fullName, phone: agentRow.phoneE164 };
      }
    }

    res.json({
      ref: order.ref,
      status: order.status,
      customerName: order.customerName,
      foundProduct: order.foundProduct ?? null,
      finalPrice: order.finalPrice ?? null,
      availability: order.availability ?? null,
      leadTime: order.leadTime ?? null,
      ispFiles,
      messages,
      agent,
      createdAt: order.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "orders track fetch error");
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// ─── Public: serve ISP-uploaded product file (no auth — visible on track page) ─

router.get("/orders/track/:ref/isp-files/:imageId", async (req, res) => {
  const { ref, imageId } = req.params;
  const imgId = parseInt(imageId, 10);
  if (isNaN(imgId)) return res.status(400).json({ error: "Invalid imageId" });

  try {
    const [order] = await db
      .select({ id: ordersTable.id })
      .from(ordersTable)
      .where(eq(ordersTable.ref, ref.toUpperCase()));
    if (!order) return res.status(404).json({ error: "Not found" });

    const [file] = await db
      .select()
      .from(orderImagesTable)
      .where(and(
        eq(orderImagesTable.id, imgId),
        eq(orderImagesTable.orderId, order.id),
        eq(orderImagesTable.uploadedBy, "isp"),
      ));
    if (!file) return res.status(404).json({ error: "File not found" });

    const objectFile = await objectStorageService.getObjectEntityFile(file.objectPath);
    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value: string, key: string) => res.setHeader(key, value));
    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (err) {
    req.log.error({ err }, "isp-files public serve error");
    res.status(500).json({ error: "Failed to serve file" });
  }
});

// ─── Authenticated: link guest orders by phone and/or email to the current user ──

router.post("/orders/link", async (req: any, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });

  const { phoneNumber } = req.body;
  // Also auto-link by the authenticated user's email (always available after login)
  const userEmail: string | null = req.user?.email?.trim() || null;
  const phone: string | null = phoneNumber?.trim() || null;

  if (!phone && !userEmail) return res.status(400).json({ error: "phoneNumber required" });

  try {
    // Build OR condition: match by phone OR by email (whichever we have)
    const conditions = [isNull(ordersTable.linkedUserId)];
    const contactConditions: any[] = [];
    if (phone) contactConditions.push(eq(ordersTable.customerPhone, phone));
    if (userEmail) contactConditions.push(eq((ordersTable as any).customerEmail, userEmail));

    const whereClause = contactConditions.length === 1
      ? and(conditions[0], contactConditions[0])
      : and(conditions[0], or(contactConditions[0], contactConditions[1]));

    const result = await db
      .update(ordersTable)
      .set({ linkedUserId: req.user.id })
      .where(whereClause)
      .returning({ id: ordersTable.id });

    res.json({ linked: result.length });
  } catch (err) {
    req.log.error({ err }, "orders link error");
    res.status(500).json({ error: "Failed to link orders" });
  }
});

// ─── Authenticated: get customer's linked image orders ────────────────────────

router.get("/orders/my", async (req: any, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });

  try {
    const orders = await db
      .select()
      .from(ordersTable)
      .where(or(
        eq(ordersTable.customerId, req.user.id),
        eq(ordersTable.linkedUserId, req.user.id)
      ))
      .orderBy(sql`${ordersTable.createdAt} DESC`);

    const withData = await Promise.all(
      orders.map(async (o) => {
        const files = await db
          .select()
          .from(orderImagesTable)
          .where(eq(orderImagesTable.orderId, o.id));
        const messages = await db
          .select()
          .from(orderMessagesTable)
          .where(and(
            eq(orderMessagesTable.orderId, o.id),
            eq(orderMessagesTable.isInternal, false)
          ))
          .orderBy(orderMessagesTable.createdAt);
        return { ...o, files, messages };
      })
    );

    res.json(withData);
  } catch (err) {
    req.log.error({ err }, "orders/my error");
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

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

// POST /orders - create order (authenticated or guest for platform=image)
const guestOrderSchema = z.object({
  platform: z.literal("image"),
  customerName: z.string().min(2).max(100).optional(),
  customerPhone: z.string().min(5).max(30).optional(),
  customerCity: z.string().min(1).max(80).optional(),
  quantity: z.number().int().positive().optional(),
  customerNotes: z.string().max(1000).optional(),
  objectPaths: z.array(z.string()).min(1).max(10),
});

router.post("/orders", async (req, res): Promise<void> => {
  // Guest submission path (platform = 'image', no auth required)
  if (!req.isAuthenticated() || (req.body && req.body.platform === "image")) {
    const parsed = guestOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      // If not authenticated at all and schema failed, check auth first
      if (!req.isAuthenticated()) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
      res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
      return;
    }

    const { customerName, customerPhone, customerCity, quantity, customerNotes, objectPaths } = parsed.data;

    try {
      const [order] = await db
        .insert(ordersTable)
        .values({
          platform: "image",
          customerName,
          customerPhone,
          customerCity,
          quantity: quantity ?? 1,
          customerNotes,
          status: "pending_review",
        })
        .returning();

      const ref = makeRef(order.id);
      await db.update(ordersTable).set({ ref }).where(eq(ordersTable.id, order.id));

      if (objectPaths.length > 0) {
        await db.insert(orderImagesTable).values(
          objectPaths.map((p) => ({ orderId: order.id, objectPath: p, uploadedBy: "customer" }))
        );
      }

      // Notify admin (fire-and-forget, but we await signed URLs first)
      const adminEmail = process.env.SMTP_ADMIN_EMAIL;
      if (adminEmail) {
        (async () => {
          // Generate signed 72-hour GET URLs for each uploaded image (max 5)
          const imageUrls: string[] = [];
          for (const p of objectPaths.slice(0, 5)) {
            try {
              const signedUrl = await objectStorageService.getSignedDownloadUrl(p);
              imageUrls.push(signedUrl);
            } catch {
              // Non-fatal: skip this image if signing fails
            }
          }

          const waDigits = customerPhone?.replace(/\D/g, '') || '';
          const imagesHtml = imageUrls.length > 0
            ? `<div style="margin:16px 0">
  <p style="font-size:12px;color:#666;margin-bottom:8px">${imageUrls.length} image${imageUrls.length > 1 ? 's' : ''} uploaded:</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px">
    ${imageUrls.map(u =>
      `<a href="${u}" target="_blank"><img src="${u}" alt="customer upload" style="width:160px;height:160px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb"/></a>`
    ).join('\n    ')}
  </div>
</div>`
            : '';

          await sendTrackedEmail({
            to: adminEmail,
            subject: `🖼️ New image request ${ref}${customerName ? ` — ${customerName}` : ''}`,
            html: `<h2 style="margin:0 0 16px;font-size:18px">New Image Sourcing Request</h2>
<table cellpadding="7" style="border-collapse:collapse;width:100%;max-width:520px;font-size:14px">
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;width:160px;vertical-align:top;padding:8px 0">Reference</td>
    <td style="font-weight:bold">${ref}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Customer</td>
    <td>${customerName || '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Phone</td>
    <td>${customerPhone
      ? `${customerPhone}${waDigits ? ` &nbsp;<a href="https://wa.me/${waDigits}" style="color:#25D366;font-weight:600">WhatsApp ↗</a>` : ''}`
      : '<em style="color:#999">Not provided</em>'}</td>
  </tr>
  ${customerCity ? `<tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">City</td>
    <td>${customerCity}</td>
  </tr>` : ''}
  <tr style="border-bottom:1px solid #f0f0f0">
    <td style="color:#666;vertical-align:top;padding:8px 0">Quantity</td>
    <td>${quantity ?? 1}</td>
  </tr>
  ${customerNotes ? `<tr>
    <td style="color:#666;vertical-align:top;padding:8px 0">Notes</td>
    <td style="white-space:pre-wrap">${customerNotes}</td>
  </tr>` : ''}
</table>
${imagesHtml}
<p style="margin-top:20px">
  <a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">View Request →</a>
</p>`,
            context: 'image_request_submitted',
            orderId: order.id,
          }).catch(() => {});
        })();
      }

      res.json({ success: true, ref, id: order.id });
    } catch (err) {
      req.log.error({ err }, "guest order submit error");
      res.status(500).json({ error: "Failed to submit request" });
    }
    return;
  }

  // Authenticated order submission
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

  const orderRef = order.ref ?? `#${order.id.toString().padStart(5, '0')}`;

  // Fire-and-forget admin notification
  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    sendTrackedEmail({
      to: adminEmail,
      subject: `🛒 New order ${orderRef} — ${order.productName ?? order.platform}`,
      html: `<h2>New Sourcing Order</h2>
<table cellpadding="6" style="border-collapse:collapse;width:100%;max-width:500px">
  <tr><td style="color:#666;width:140px">Order Ref</td><td><strong>${orderRef}</strong></td></tr>
  <tr><td style="color:#666">Customer Email</td><td><a href="mailto:${req.user.email}">${req.user.email}</a></td></tr>
  <tr><td style="color:#666">Product</td><td>${order.productName ?? '—'}</td></tr>
  <tr><td style="color:#666">Platform</td><td>${order.platform}</td></tr>
  <tr><td style="color:#666">Quantity</td><td>${order.quantity}</td></tr>
  ${(order as any).color ? `<tr><td style="color:#666">Color</td><td>${(order as any).color}</td></tr>` : ''}
  ${(order as any).size ? `<tr><td style="color:#666">Size</td><td>${(order as any).size}</td></tr>` : ''}
  ${(order as any).customerNotes ? `<tr><td style="color:#666">Notes</td><td>${(order as any).customerNotes}</td></tr>` : ''}
</table>
<p style="margin-top:16px"><a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Review Order →</a></p>`,
      context: 'order_submitted',
      orderId: order.id,
    }).catch(() => {});
  }

  // Fire-and-forget customer order confirmation
  sendTrackedEmail({
    to: req.user.email,
    subject: `Dalabkaagu waa la helay — Order received (${orderRef})`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
<div style="background:#1e3a5f;padding:24px 32px;border-radius:12px 12px 0 0">
  <h1 style="color:#fff;margin:0;font-size:20px">Dalabkaagu waa la helay</h1>
  <p style="color:#fbbf24;margin:4px 0 0;font-size:13px">Your order has been received — ${orderRef}</p>
</div>
<div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
  <p style="color:#374151">Dalabkaaga waa la helay. Waxaan la xiriiri doonaa si aan u diyaarinno qiimaha.<br>
  <em>We have received your sourcing request and will prepare a quotation shortly.</em></p>
  <table cellpadding="6" style="border-collapse:collapse;width:100%;margin:16px 0;background:#f9fafb;border-radius:8px">
    <tr><td style="color:#6b7280;width:130px;padding:8px 10px">Order Ref</td><td style="font-weight:bold;padding:8px 10px">${orderRef}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Product</td><td style="padding:8px 10px">${order.productName ?? order.platform ?? '—'}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Quantity</td><td style="padding:8px 10px">${order.quantity}</td></tr>
  </table>
  <p style="margin-top:20px">
    <a href="https://dalboiyofaido.com/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Fiiri Dalabkaaga — View Order</a>
  </p>
  <p style="color:#6b7280;font-size:13px;margin-top:24px;border-top:1px solid #f3f4f6;padding-top:16px">
    Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido &middot; <a href="https://dalboiyofaido.com">dalboiyofaido.com</a>
  </p>
</div>
</div>`,
    context: 'order_confirmation_customer',
    orderId: order.id,
  }).catch(() => {});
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
  const isAgent = req.user.role === "agent" || req.user.role === "senior_agent";

  // Agents: find their profile ID so we can match assisted_by_agent_id
  let agentProfileId: number | null = null;
  if (isAgent) {
    const [ap] = await db
      .select({ id: agentProfilesTable.id })
      .from(agentProfilesTable)
      .where(eq(agentProfilesTable.userId, req.user.id))
      .limit(1);
    agentProfileId = ap?.id ?? null;
  }

  const whereClause = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : isIsp
    ? and(eq(ordersTable.id, params.data.id), eq(ordersTable.ispId, req.user.id))
    : isAgent && agentProfileId != null
    ? and(eq(ordersTable.id, params.data.id), eq(ordersTable.assistedByAgentId, agentProfileId))
    : and(
        eq(ordersTable.id, params.data.id),
        or(eq(ordersTable.customerId, req.user.id), eq(ordersTable.linkedUserId, req.user.id))
      );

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

  // Strip admin-only fields for non-admin, non-ISP, non-agent users
  const responseOrder = (isAdmin || isIsp || (isAgent && agentProfileId != null))
    ? order
    : {
        id: order.id,
        ref: order.ref,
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

  // Fetch assigned agent info for customer display
  let agent: { name: string | null; phone: string | null } | null = null;
  if (order.assistedByAgentId) {
    const [agentRow] = await db
      .select({ fullName: agentProfilesTable.fullName, phoneE164: agentProfilesTable.phoneE164 })
      .from(agentProfilesTable)
      .where(eq(agentProfilesTable.id, order.assistedByAgentId));
    if (agentRow) {
      agent = { name: agentRow.fullName, phone: agentRow.phoneE164 };
    }
  }

  res.json({
    ...responseOrder,
    imageCount: images.length,
    images,
    messages,
    quotation: quotation ?? null,
    payment: payment ?? null,
    agent,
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

  const isIsp = req.user.role === "international_sourcing_partner";
  const uploadedBy = isAdmin ? "admin" : isIsp ? "isp" : "customer";

  const [image] = await db
    .insert(orderImagesTable)
    .values({ orderId: params.data.id, objectPath: parsed.data.objectPath, uploadedBy })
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
      isInternal: parsed.data.isInternal ?? false,
    })
    .returning();

  res.status(201).json(message);
});

// POST /orders/:id/payment - submit payment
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

  if (order.status !== "accepted" && order.status !== "partial_payment") {
    res.status(409).json({ error: `Cannot submit payment: order status is "${order.status}"` });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      ...parsed.data,
      orderId: params.data.id,
      paymentDate: parsed.data.paymentDate ? new Date(parsed.data.paymentDate) : undefined,
    })
    .returning();

  await db
    .update(ordersTable)
    .set({ status: "payment_submitted", updatedAt: new Date() })
    .where(eq(ordersTable.id, params.data.id));

  res.status(201).json(payment);

  // Shared values for both admin + customer emails
  const payRef = order.ref ?? `#${order.id.toString().padStart(5, '0')}`;
  const waDigits = parsed.data.senderPhone?.replace(/\D/g, '') ?? '';
  const methodLabel = parsed.data.paymentMethod === 'business_zaad' ? 'Business ZAAD' : 'Private ZAAD';

  // Notify admin of payment submission
  const adminEmailPay = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmailPay) {
    sendTrackedEmail({
      to: adminEmailPay,
      subject: `💳 Payment submitted — ${payRef} (${parsed.data.currency} ${parsed.data.amountSent})`,
      html: `<h2>Payment Proof Submitted</h2>
<p>A customer has submitted payment proof for review.</p>
<table cellpadding="6" style="border-collapse:collapse;width:100%;max-width:500px">
  <tr><td style="color:#666;width:160px">Order Ref</td><td><strong>${payRef}</strong></td></tr>
  <tr><td style="color:#666">Product</td><td>${order.productName ?? order.platform ?? '—'}</td></tr>
  <tr><td style="color:#666">Quantity</td><td>${order.quantity}</td></tr>
  <tr><td style="color:#666">Customer Email</td><td><a href="mailto:${req.user.email}">${req.user.email}</a></td></tr>
  <tr><td style="color:#666">Sender Name</td><td><strong>${parsed.data.senderName ?? '—'}</strong></td></tr>
  <tr><td style="color:#666">ZAAD Phone</td><td>${parsed.data.senderPhone ?? '—'}${waDigits ? ` &nbsp;<a href="https://wa.me/${waDigits}">WhatsApp ↗</a>` : ''}</td></tr>
  <tr><td style="color:#666">Amount Sent</td><td><strong>${parsed.data.amountSent} ${parsed.data.currency}</strong></td></tr>
  <tr><td style="color:#666">Payment Method</td><td>${methodLabel}</td></tr>
  <tr><td style="color:#666">Transaction ID</td><td><code style="background:#f4f4f4;padding:2px 6px;border-radius:4px">${parsed.data.transactionId}</code></td></tr>
</table>
<p style="margin-top:16px"><a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Verify Payment →</a></p>`,
      context: 'payment_submitted',
      orderId: order.id,
    }).catch(() => {});
  }

  // Customer acknowledgment — payment received, pending verification
  sendTrackedEmail({
    to: req.user.email,
    subject: `Lacag-bixintii la helay — Payment received (${payRef})`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
<div style="background:#1e3a5f;padding:24px 32px;border-radius:12px 12px 0 0">
  <h1 style="color:#fff;margin:0;font-size:20px">Lacag-bixintii la helay</h1>
  <p style="color:#fbbf24;margin:4px 0 0;font-size:13px">Payment proof received — ${payRef}</p>
</div>
<div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
  <p style="color:#374151">Lacag-bixintaada waa la helay. Kooxdayadu waxay xaqiijin doontaa oo kuu ogeysiisan doontaa.<br>
  <em>Your payment proof has been received. Our team will verify it and confirm shortly.</em></p>
  <table cellpadding="6" style="border-collapse:collapse;width:100%;margin:16px 0;background:#f9fafb;border-radius:8px">
    <tr><td style="color:#6b7280;width:130px;padding:8px 10px">Order Ref</td><td style="font-weight:bold;padding:8px 10px">${payRef}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Amount Sent</td><td style="font-weight:bold;padding:8px 10px">${parsed.data.amountSent} ${parsed.data.currency}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Transaction ID</td><td style="font-family:monospace;padding:8px 10px">${parsed.data.transactionId}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Method</td><td style="padding:8px 10px">${methodLabel}</td></tr>
  </table>
  <p style="margin-top:20px">
    <a href="https://dalboiyofaido.com/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Fiiri Dalabkaaga — View Order</a>
  </p>
  <p style="color:#6b7280;font-size:13px;margin-top:24px;border-top:1px solid #f3f4f6;padding-top:16px">
    Mahadsanid — Thank you,<br>Dalbo iyo Faa'iido &middot; <a href="https://dalboiyofaido.com">dalboiyofaido.com</a>
  </p>
</div>
</div>`,
    context: 'payment_submitted_customer',
    orderId: order.id,
  }).catch(() => {});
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

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, params.data.id), eq(ordersTable.customerId, req.user.id)));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const NON_CANCELLABLE = ["cancelled", "delivered", "rejected"];
  if (NON_CANCELLABLE.includes(order.status)) {
    res.status(409).json({ error: `Cannot cancel an order with status "${order.status}"` });
    return;
  }

  const hasPayment = order.status === "payment_submitted" || order.status === "payment_verified" || order.status === "partial_payment";

  const isFinalCancel = order.status === "cancellation_requested" || req.user.role === "admin";

  const newStatus = isFinalCancel ? "cancelled" : "cancellation_requested";

  const cancelledAt = isFinalCancel ? new Date() : null;

  const [updated] = await db
    .update(ordersTable)
    .set({
      status: newStatus,
      cancelledAt: cancelledAt ?? undefined,
      cancelledByUserId: isFinalCancel ? req.user.id : undefined,
      cancellationReason: parsed.data.reason,
      cancellationNote: parsed.data.note,
      previousStatus: order.status,
      hadPaymentSubmitted: hasPayment,
      updatedAt: new Date(),
    })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  res.json({
    id: params.data.id,
    status: newStatus,
    previousStatus: order.status,
    cancellationReason: parsed.data.reason,
    cancelledAt: cancelledAt,
    requestOnly: !isFinalCancel,
  });

  // Notify admin of cancellation
  const adminEmailCancel = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmailCancel && updated) {
    const orderRef = updated.ref ?? `#${params.data.id.toString().padStart(5, '0')}`;
    const isRequest = newStatus === 'cancellation_requested';
    sendTrackedEmail({
      to: adminEmailCancel,
      subject: `${isRequest ? '⚠️ Cancellation Requested' : '❌ Order Cancelled'} — ${orderRef}`,
      html: `<h2>${isRequest ? 'Cancellation Requested' : 'Order Cancelled'}</h2>
<p>${isRequest
  ? 'A customer has requested to cancel their order. Please review and confirm or contact them.'
  : 'An order has been cancelled.'}</p>
<table cellpadding="6" style="border-collapse:collapse;width:100%;max-width:500px">
  <tr><td style="color:#666;width:160px">Order Ref</td><td><strong>${orderRef}</strong></td></tr>
  <tr><td style="color:#666">Product</td><td>${updated.productName ?? updated.platform ?? '—'}</td></tr>
  <tr><td style="color:#666">Customer Email</td><td><a href="mailto:${req.user.email}">${req.user.email}</a></td></tr>
  <tr><td style="color:#666">Reason</td><td>${parsed.data.reason ?? '—'}</td></tr>
  ${parsed.data.note ? `<tr><td style="color:#666">Note</td><td>${parsed.data.note}</td></tr>` : ''}
  <tr><td style="color:#666">Previous Status</td><td>${order.status}</td></tr>
  <tr><td style="color:#666;color:${hasPayment ? '#c0392b' : '#666'}">Had Payment</td><td>${hasPayment ? '<strong style="color:#c0392b">⚠️ Yes — check if refund is needed</strong>' : 'No'}</td></tr>
</table>
<p style="margin-top:16px"><a href="https://dalboiyofaido.com/admin/orders/${params.data.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">View Order →</a></p>`,
      context: 'order_cancelled',
      orderId: params.data.id,
    }).catch(() => {});
  }
});

// POST /orders/cart-checkout — create a direct gallery purchase order with ZAAD payment info
router.post("/orders/cart-checkout", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { items, zaadMethod, senderPhone, senderZaad, transactionRef, screenshotPath, phone, cartTotal, customerNotes } = req.body as {
    items: { productId: string; productSlug: string; productName: string; price: number; quantity: number }[];
    zaadMethod: string;
    senderPhone?: string;
    senderZaad?: string;
    transactionRef?: string;
    screenshotPath?: string;
    phone?: string;
    cartTotal: number;
    customerNotes?: string;
  };

  // Accept senderPhone (new field) or senderZaad (legacy field name)
  const resolvedSenderPhone = senderPhone?.trim() || senderZaad?.trim() || "";

  if (!items?.length) { res.status(400).json({ error: "Cart is empty" }); return; }
  if (!resolvedSenderPhone) { res.status(400).json({ error: "ZAAD sender phone number required" }); return; }

  // Create a single order summarising the cart
  const firstItem = items[0]!;
  const productSummary = items.length === 1
    ? `${firstItem.productName} × ${firstItem.quantity}`
    : `${firstItem.productName} + ${items.length - 1} more item${items.length > 2 ? "s" : ""}`;

  const [order] = await db
    .insert(ordersTable)
    .values({
      customerId: req.user.id,
      platform: "gallery",
      productName: productSummary,
      quantity: items.reduce((s, i) => s + i.quantity, 0),
      customerNotes: customerNotes || null,
    })
    .returning();

  // Update with generated ref
  const ref = makeRef(order.id);
  await db.update(ordersTable).set({ ref, updatedAt: new Date() }).where(eq(ordersTable.id, order.id));

  // Create payment record so admin can verify
  await db.insert(paymentsTable).values({
    orderId: order.id,
    paymentMethod: (zaadMethod as "business_zaad" | "private_zaad") ?? "business_zaad",
    currency: "USD",
    amountSent: String(cartTotal.toFixed(2)),
    senderPhone: resolvedSenderPhone,
    transactionId: transactionRef?.trim() || "",
    screenshotPath: screenshotPath?.trim() || "",
  });

  // Move order to payment_submitted right away (customer already sent ZAAD)
  await db.update(ordersTable)
    .set({ status: "payment_submitted", updatedAt: new Date() })
    .where(eq(ordersTable.id, order.id));

  res.status(201).json({ ref, orderId: order.id });

  // Admin notification
  const adminEmail = process.env.SMTP_ADMIN_EMAIL;
  if (adminEmail) {
    const itemList = items.map((i) => `• ${i.productName} × ${i.quantity} @ ${i.price.toFixed(2)}`).join("\n");
    sendTrackedEmail({
      to: adminEmail,
      subject: `🛒 Gallery Order + ZAAD — ${ref} (${cartTotal.toFixed(2)})`,
      html: `<h2>New Gallery Purchase</h2>
<p>A customer placed a direct buy order and submitted ZAAD payment.</p>
<table cellpadding="6" style="border-collapse:collapse;width:100%;max-width:500px">
  <tr><td style="color:#666;width:140px">Order Ref</td><td><strong>${ref}</strong></td></tr>
  <tr><td style="color:#666">Customer</td><td><a href="mailto:${req.user.email}">${req.user.email}</a></td></tr>
  <tr><td style="color:#666">ZAAD Method</td><td>${zaadMethod === "business_zaad" ? "Business ZAAD" : "Private ZAAD"}</td></tr>
  <tr><td style="color:#666">Sender Phone</td><td>${resolvedSenderPhone}</td></tr>
  ${transactionRef?.trim() ? `<tr><td style="color:#666">Transaction Ref</td><td><strong>${transactionRef.trim()}</strong></td></tr>` : ""}
  <tr><td style="color:#666">Amount</td><td><strong>${cartTotal.toFixed(2)}</strong></td></tr>
</table>
<pre style="background:#f9fafb;padding:12px;border-radius:8px;font-size:13px;margin-top:12px">${itemList}</pre>
<p style="margin-top:16px"><a href="https://dalboiyofaido.com/admin/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Verify Payment →</a></p>`,
      context: 'order_submitted',
      orderId: order.id,
    }).catch(() => {});
  }

  // Customer confirmation
  sendTrackedEmail({
    to: req.user.email,
    subject: `Dalabkaagu waa la helay — Order confirmed (${ref})`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
<div style="background:#1e3a5f;padding:24px 32px;border-radius:12px 12px 0 0">
  <h1 style="color:#fff;margin:0;font-size:20px">Dalabkaagu waa la helay! 🎉</h1>
  <p style="color:#fbbf24;margin:4px 0 0;font-size:13px">Gallery order received — ${ref}</p>
</div>
<div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
  <p style="color:#374151">Waxaan xaqiijiyay lacagtaada ZAAD-ka. Waxaan soo xaqiijin doonaa xaaladda dalabkaaga.<br>
  <em>We've received your gallery order and ZAAD payment details. We will verify and process shortly.</em></p>
  <table cellpadding="6" style="border-collapse:collapse;width:100%;margin:16px 0;background:#f9fafb;border-radius:8px">
    <tr><td style="color:#6b7280;width:130px;padding:8px 10px">Order Ref</td><td style="font-weight:bold;padding:8px 10px">${ref}</td></tr>
    <tr><td style="color:#6b7280;padding:8px 10px">Total</td><td style="padding:8px 10px">${cartTotal.toFixed(2)}</td></tr>
  </table>
  <p style="margin-top:20px">
    <a href="https://dalboiyofaido.com/orders/${order.id}" style="background:#1e3a5f;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Fiiri Dalabkaaga — View Order</a>
  </p>
</div>
</div>`,
    context: 'order_confirmation_customer',
    orderId: order.id,
  }).catch(() => {});
});

// GET /orders/my-agent - get agent assigned to current customer
router.get("/orders/my-agent", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const [agentOrder] = await db
      .select({ assistedByAgentId: ordersTable.assistedByAgentId })
      .from(ordersTable)
      .where(
        and(
          eq(ordersTable.customerId, req.user.id),
          sql`${ordersTable.assistedByAgentId} IS NOT NULL`
        )
      )
      .orderBy(sql`${ordersTable.createdAt} DESC`)
      .limit(1);

    if (!agentOrder?.assistedByAgentId) {
      res.status(404).json({ error: "No agent assigned" });
      return;
    }

    const [agent] = await db
      .select()
      .from(agentProfilesTable)
      .where(eq(agentProfilesTable.id, agentOrder.assistedByAgentId));

    if (!agent) {
      res.status(404).json({ error: "Agent not found" });
      return;
    }

    res.json({
      agentId: agent.agentId,
      agentName: agent.fullName,
      city: agent.city,
      badge: agent.badgeLevel ?? "standard",
      whatsappNumber: agent.phoneE164,
    });
  } catch (err) {
    req.log.error({ err }, "my-agent error");
    res.status(500).json({ error: "Failed to fetch agent" });
  }
});

export default router;
