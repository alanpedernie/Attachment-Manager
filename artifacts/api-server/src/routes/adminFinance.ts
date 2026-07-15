import { Router } from "express";
import { db } from "@workspace/db";
import {
  paymentsTable, ordersTable, quotationsTable,
  agentCommissionRecordsTable,
} from "@workspace/db";
import {
  paymentAllocationsTable, supplierSettlementsTable,
  shippingConsolidationsTable, shippingConsolidationOrdersTable,
  platformRevenueTable, businessExpensesTable, payoutBatchesTable,
  financialAuditLogsTable,
} from "@workspace/db";
import { eq, sql, sum, and, gte, lte, inArray, desc, asc } from "drizzle-orm";
import { authMiddleware } from "../middlewares/authMiddleware";

const router = Router();

// ─── Admin-only guard ────────────────────────────────────────────────────────
function requireAdmin(req: any, res: any, next: any) {
  if (!req.user || (req.user.role !== "admin" && req.user.role !== "staff")) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

router.use("/admin/finance", authMiddleware, requireAdmin);
router.use("/admin/supplier-settlements", authMiddleware, requireAdmin);
router.use("/admin/shipping-consolidations", authMiddleware, requireAdmin);
router.use("/admin/platform-revenue", authMiddleware, requireAdmin);
router.use("/admin/business-expenses", authMiddleware, requireAdmin);
router.use("/admin/money-center", authMiddleware, requireAdmin);
router.use("/admin/payout-batches", authMiddleware, requireAdmin);

// ─────────────────────────────────────────────────────────────────────────────
// MONEY CENTER SUMMARY
// GET /api/admin/money-center
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/money-center", async (req, res) => {
  try {
    // Total customer payments confirmed
    const [confirmedPaymentsRow] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount_sent), 0)::text` })
      .from(paymentsTable)
      .where(eq(paymentsTable.status, "confirmed"));

    // Payment allocations by type (sum per allocation_type)
    const allocsByType = await db
      .select({
        allocationType: paymentAllocationsTable.allocationType,
        total: sql<string>`COALESCE(SUM(amount), 0)::text`,
      })
      .from(paymentAllocationsTable)
      .where(inArray(paymentAllocationsTable.status, ["reserved", "funded", "partially_released"]))
      .groupBy(paymentAllocationsTable.allocationType);

    const byType: Record<string, number> = {};
    for (const row of allocsByType) {
      byType[row.allocationType] = parseFloat(row.total);
    }

    // Agent commissions
    const [agentCommPending] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(agentCommissionRecordsTable)
      .where(inArray(agentCommissionRecordsTable.status, ["estimated", "pending_verification", "earned"]));
    const [agentCommApproved] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(agentCommissionRecordsTable)
      .where(eq(agentCommissionRecordsTable.status, "approved_for_payout"));
    const [agentCommPaid] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(agentCommissionRecordsTable)
      .where(eq(agentCommissionRecordsTable.status, "paid"));

    // Platform revenue
    const [platformRevEarned] = await db
      .select({ total: sql<string>`COALESCE(SUM(net_amount), 0)::text` })
      .from(platformRevenueTable)
      .where(inArray(platformRevenueTable.status, ["earned", "invoiced"]));
    const [platformRevReceived] = await db
      .select({ total: sql<string>`COALESCE(SUM(net_amount), 0)::text` })
      .from(platformRevenueTable)
      .where(eq(platformRevenueTable.status, "received"));

    // Outstanding balances from payments with remaining_balance
    const [outstandingCustomer] = await db
      .select({ total: sql<string>`COALESCE(SUM(remaining_balance), 0)::text` })
      .from(paymentsTable)
      .where(
        and(
          inArray(paymentsTable.status, ["partial", "under_review"]),
          sql`remaining_balance > 0`
        )
      );

    // Supplier settlements outstanding
    const [outstandingSupplier] = await db
      .select({ total: sql<string>`COALESCE(SUM(remaining_balance), 0)::text` })
      .from(supplierSettlementsTable)
      .where(inArray(supplierSettlementsTable.status, ["awaiting_customer_payment", "ready_to_pay", "partially_paid"]));

    // Shipping reserve released (paid) vs total reserved
    const [shippingPaid] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(paymentAllocationsTable)
      .where(
        and(
          eq(paymentAllocationsTable.allocationType, "shipping_reserve"),
          eq(paymentAllocationsTable.status, "paid")
        )
      );
    // Outstanding shipping (reserved, not yet paid to carrier)
    const [outstandingShipping] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(paymentAllocationsTable)
      .where(
        and(
          eq(paymentAllocationsTable.allocationType, "shipping_reserve"),
          inArray(paymentAllocationsTable.status, ["reserved", "funded", "partially_released"])
        )
      );

    const supplierReserve = byType["supplier_reserve"] ?? 0;
    const shippingReserve = byType["shipping_reserve"] ?? 0;
    const localDeliveryReserve = byType["local_delivery_reserve"] ?? 0;
    const agentCommissionReserve = byType["agent_commission"] ?? 0;
    const platformRevenueAlloc = byType["platform_revenue"] ?? 0;
    const refundReserve = byType["refund_dispute_reserve"] ?? 0;
    const otherReserve = byType["other_reserve"] ?? 0;
    const processingFeeAlloc = byType["processing_fee"] ?? 0;

    const totalConfirmed = parseFloat(confirmedPaymentsRow?.total ?? "0");
    const agentPending = parseFloat(agentCommPending?.total ?? "0");

    // Available operational balance = platform revenue received - direct costs
    // NOTE: reserved funds are NEVER included in available balance
    const platformReceivedNum = parseFloat(platformRevReceived?.total ?? "0");

    const [directCosts] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(businessExpensesTable)
      .where(eq(businessExpensesTable.isDirect, true));
    const [opExpenses] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(businessExpensesTable)
      .where(eq(businessExpensesTable.isDirect, false));

    const availableOperational = Math.max(
      0,
      platformReceivedNum - parseFloat(directCosts?.total ?? "0")
    );

    res.json({
      summary: {
        // Customer money
        totalCustomerPaymentsRecorded: totalConfirmed,
        outstandingCustomerBalance: parseFloat(outstandingCustomer?.total ?? "0"),
        // Reserved funds (NOT company money)
        supplierFundsReserved: supplierReserve,
        shippingFundsReserved: shippingReserve,
        localDeliveryFundsReserved: localDeliveryReserve,
        // Agent commissions
        agentCommissionPending: agentPending,
        agentCommissionEarned: parseFloat(agentCommApproved?.total ?? "0"),
        agentCommissionPaid: parseFloat(agentCommPaid?.total ?? "0"),
        // Platform revenue
        platformRevenueEarned: parseFloat(platformRevEarned?.total ?? "0"),
        platformRevenueReceived: parseFloat(platformRevReceived?.total ?? "0"),
        // Outstanding obligations
        outstandingSupplierPayments: parseFloat(outstandingSupplier?.total ?? "0"),
        outstandingShippingPayments: parseFloat(outstandingShipping?.total ?? "0"),
        // Available to the company (EXCLUDES all reserves)
        availableOperationalBalance: availableOperational,
        // Profit estimate
        grossPlatformRevenue: parseFloat(platformRevEarned?.total ?? "0"),
        directCosts: parseFloat(directCosts?.total ?? "0"),
        grossProfit: parseFloat(platformRevEarned?.total ?? "0") - parseFloat(directCosts?.total ?? "0"),
        operatingExpenses: parseFloat(opExpenses?.total ?? "0"),
        estimatedNetProfit:
          parseFloat(platformRevEarned?.total ?? "0")
          - parseFloat(directCosts?.total ?? "0")
          - parseFloat(opExpenses?.total ?? "0"),
      },
      // For the chart / breakdown
      allocationBreakdown: {
        supplierReserve,
        shippingReserve,
        localDeliveryReserve,
        agentCommissionReserve,
        platformRevenueAlloc,
        refundReserve,
        otherReserve,
        processingFeeAlloc,
      },
      currency: "USD",
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Money center error:", err);
    res.status(500).json({ error: "Failed to load money center" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM PAYMENT AND CREATE ALLOCATIONS
// POST /api/admin/payments/:id/confirm-allocate
// ─────────────────────────────────────────────────────────────────────────────
router.post("/admin/payments/:id/confirm-allocate", authMiddleware, requireAdmin, async (req, res) => {
  const paymentId = parseInt(req.params.id);
  if (isNaN(paymentId)) return res.status(400).json({ error: "Invalid payment ID" });

  const { allocations, verificationNotes } = req.body as {
    allocations: Array<{
      allocationType: string;
      amount: number;
      beneficiaryType?: string;
      beneficiaryId?: string;
    }>;
    verificationNotes?: string;
  };

  if (!allocations || !Array.isArray(allocations) || allocations.length === 0) {
    return res.status(400).json({ error: "allocations array is required" });
  }

  try {
    const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
    if (!payment) return res.status(404).json({ error: "Payment not found" });

    // ── Idempotency: if already confirmed AND allocations already exist, return them ──
    if (payment.status === "confirmed") {
      const existing = await db.select().from(paymentAllocationsTable)
        .where(eq(paymentAllocationsTable.paymentId, paymentId));
      if (existing.length > 0) {
        return res.status(409).json({
          error: "Payment is already confirmed and allocated",
          allocations: existing,
          idempotent: true,
        });
      }
      // Confirmed but no allocations yet — allow re-allocation (edge case recovery)
    }

    const totalAllocated = allocations.reduce((sum, a) => sum + a.amount, 0);
    const amountSent = parseFloat(payment.amountSent ?? "0");
    if (Math.abs(totalAllocated - amountSent) > 0.02) {
      return res.status(400).json({
        error: `Allocations total (${totalAllocated.toFixed(4)}) must equal payment amount (${amountSent.toFixed(4)})`,
        difference: totalAllocated - amountSent,
      });
    }

    // Fetch the accepted quotation for this order to link quotation_id and customer_id
    const [quotation] = await db.select().from(quotationsTable)
      .where(and(eq(quotationsTable.orderId, payment.orderId), eq(quotationsTable.status, "accepted")));
    const [order] = await db.select({ customerId: ordersTable.customerId })
      .from(ordersTable).where(eq(ordersTable.id, payment.orderId));

    // Confirm payment
    await db.update(paymentsTable).set({
      status: "confirmed",
      recipientConfirmed: true,
      verifiedBy: req.user!.id,
      verifiedAt: new Date(),
    }).where(eq(paymentsTable.id, paymentId));

    // Create allocation records
    const allocationRows = allocations.map(a => ({
      paymentId,
      orderId: payment.orderId,
      quotationId: quotation?.id ?? null,
      customerId: order?.customerId ?? null,
      allocationType: a.allocationType,
      amount: a.amount.toString(),
      currency: payment.currency,
      status: "reserved",
      beneficiaryType: a.beneficiaryType ?? null,
      beneficiaryId: a.beneficiaryId ?? null,
      notes: verificationNotes ?? null,
    }));
    const created = await db.insert(paymentAllocationsTable).values(allocationRows).returning();

    // Audit log
    await db.insert(financialAuditLogsTable).values({
      actorId: req.user!.id,
      action: "confirm_payment_and_allocate",
      entityType: "payment",
      entityId: String(paymentId),
      oldValue: { status: payment.status },
      newValue: { status: "confirmed", allocationsCount: created.length, totalAllocated },
      amount: amountSent.toString(),
      currency: payment.currency,
    });

    res.json({ ok: true, payment: { id: paymentId, status: "confirmed" }, allocations: created });
  } catch (err) {
    console.error("Confirm-allocate error:", err);
    res.status(500).json({ error: "Failed to confirm payment and create allocations" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT ALLOCATIONS FOR AN ORDER
// GET /api/admin/orders/:id/allocations
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/orders/:id/allocations", authMiddleware, requireAdmin, async (req, res) => {
  const orderId = parseInt(req.params.id);
  if (isNaN(orderId)) return res.status(400).json({ error: "Invalid order ID" });
  try {
    const allocations = await db
      .select()
      .from(paymentAllocationsTable)
      .where(eq(paymentAllocationsTable.orderId, orderId))
      .orderBy(paymentAllocationsTable.createdAt);

    const payments = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.orderId, orderId))
      .orderBy(paymentsTable.createdAt);

    const quotation = await db
      .select()
      .from(quotationsTable)
      .where(and(eq(quotationsTable.orderId, orderId), eq(quotationsTable.status, "accepted")))
      .limit(1);

    res.json({ allocations, payments, quotation: quotation[0] ?? null });
  } catch (err) {
    res.status(500).json({ error: "Failed to load order financial data" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ORDER FINANCE TIMELINE
// GET /api/admin/orders/:id/finance-timeline
// Returns a chronological list of all financial events for an order.
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/orders/:id/finance-timeline", authMiddleware, requireAdmin, async (req, res) => {
  const orderId = parseInt(req.params.id);
  if (isNaN(orderId)) return res.status(400).json({ error: "Invalid order ID" });
  try {
    const [auditLogs, allocations, payments, commissions] = await Promise.all([
      db.select().from(financialAuditLogsTable)
        .where(eq(financialAuditLogsTable.entityId, String(orderId)))
        .orderBy(financialAuditLogsTable.createdAt),
      db.select().from(paymentAllocationsTable)
        .where(eq(paymentAllocationsTable.orderId, orderId))
        .orderBy(paymentAllocationsTable.createdAt),
      db.select().from(paymentsTable)
        .where(eq(paymentsTable.orderId, orderId))
        .orderBy(paymentsTable.createdAt),
      db.select().from(agentCommissionRecordsTable)
        .where(eq(agentCommissionRecordsTable.orderId, orderId))
        .orderBy(agentCommissionRecordsTable.createdAt),
    ]);

    // Build a unified timeline from all sources
    const events: Array<{
      eventType: string;
      label: string;
      date: Date | string;
      amount?: string;
      currency?: string;
      actorId?: string | null;
      status?: string;
      notes?: string | null;
      referenceId?: string | number;
      referenceType?: string;
    }> = [];

    for (const p of payments) {
      events.push({
        eventType: "payment_submitted",
        label: p.status === "confirmed" ? "Customer payment confirmed" : "Customer payment submitted",
        date: p.createdAt,
        amount: p.amountSent ?? undefined,
        currency: p.currency,
        status: p.status,
        referenceId: p.id,
        referenceType: "payment",
        actorId: null,
      });
    }

    for (const a of allocations) {
      const labelMap: Record<string, string> = {
        supplier_reserve:       "Supplier reserve funded",
        shipping_reserve:       "Shipping reserve funded",
        local_delivery_reserve: "Local delivery reserve funded",
        agent_commission:       "Agent commission reserve funded",
        platform_revenue:       "Platform revenue recognized",
        processing_fee:         "Processing fee allocated",
        refund_dispute_reserve: "Refund / dispute reserve funded",
        other_reserve:          "Other reserve allocated",
      };
      events.push({
        eventType: `allocation_${a.allocationType}`,
        label: labelMap[a.allocationType] ?? `Allocation: ${a.allocationType}`,
        date: a.createdAt,
        amount: a.amount,
        currency: a.currency,
        status: a.status,
        referenceId: a.id,
        referenceType: "allocation",
        actorId: a.releasedBy ?? null,
        notes: a.notes,
      });
    }

    for (const c of commissions) {
      const statusLabels: Record<string, string> = {
        estimated:            "Agent commission estimated",
        pending_verification: "Agent commission pending verification",
        earned:               "Agent commission earned",
        approved_for_payout:  "Agent commission approved for payout",
        paid:                 "Agent commission paid",
        reversed:             "Agent commission reversed",
        disputed:             "Agent commission disputed",
      };
      events.push({
        eventType: `commission_${c.status}`,
        label: statusLabels[c.status] ?? `Commission: ${c.status}`,
        date: c.createdAt,
        amount: c.commissionAmount,
        currency: c.currency ?? "USD",
        status: c.status,
        referenceId: c.id,
        referenceType: "commission",
        actorId: null,
      });
    }

    for (const log of auditLogs) {
      // Avoid duplicating events already captured above
      if (["confirm_payment_and_allocate"].includes(log.action)) continue;
      events.push({
        eventType: `audit_${log.action}`,
        label: log.action.replace(/_/g, " "),
        date: log.createdAt,
        amount: log.amount ?? undefined,
        currency: log.currency ?? undefined,
        actorId: log.actorId,
        notes: log.notes,
        referenceId: log.id,
        referenceType: "audit_log",
      });
    }

    // Sort chronologically
    events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    res.json({ orderId, timeline: events });
  } catch (err) {
    console.error("Finance timeline error:", err);
    res.status(500).json({ error: "Failed to load finance timeline" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// SUPPLIER SETTLEMENTS
// GET/POST /api/admin/supplier-settlements
// PATCH    /api/admin/supplier-settlements/:id
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/supplier-settlements", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(supplierSettlementsTable)
      .orderBy(desc(supplierSettlementsTable.createdAt));
    res.json({ settlements: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load supplier settlements" });
  }
});

router.post("/admin/supplier-settlements", async (req, res) => {
  const {
    supplierName, orderIds, productAmountDue, currency = "USD",
    paymentMethod, alibabaOrderNumber, alipayRecipient, tradeAssuranceRef,
    mastercardTransactionRef, paidAmount = 0, paymentDate, status = "awaiting_customer_payment", notes,
  } = req.body;

  if (!supplierName || !productAmountDue) {
    return res.status(400).json({ error: "supplierName and productAmountDue are required" });
  }

  try {
    const remaining = (parseFloat(productAmountDue) - parseFloat(String(paidAmount ?? 0))).toString();
    const [created] = await db.insert(supplierSettlementsTable).values({
      supplierName,
      orderIds: orderIds ?? [],
      productAmountDue: String(productAmountDue),
      currency,
      paymentMethod,
      alibabaOrderNumber,
      alipayRecipient,
      tradeAssuranceRef,
      mastercardTransactionRef,
      paidAmount: String(paidAmount),
      remainingBalance: remaining,
      paymentDate: paymentDate ? new Date(paymentDate) : null,
      status,
      notes,
      createdBy: req.user!.id,
    }).returning();

    await db.insert(financialAuditLogsTable).values({
      actorId: req.user!.id,
      action: "create_supplier_settlement",
      entityType: "supplier_settlement",
      entityId: String(created.id),
      newValue: { supplierName, productAmountDue, currency, status },
      amount: String(productAmountDue),
      currency,
    });

    res.status(201).json({ settlement: created });
  } catch (err) {
    res.status(500).json({ error: "Failed to create supplier settlement" });
  }
});

router.patch("/admin/supplier-settlements/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    const [existing] = await db.select().from(supplierSettlementsTable).where(eq(supplierSettlementsTable.id, id));
    if (!existing) return res.status(404).json({ error: "Settlement not found" });

    const updates: Partial<typeof supplierSettlementsTable.$inferInsert> = {};
    const allowed = [
      "supplierName", "orderIds", "productAmountDue", "currency", "paymentMethod",
      "alibabaOrderNumber", "alipayRecipient", "tradeAssuranceRef", "mastercardTransactionRef",
      "paymentProofPath", "paidAmount", "paymentDate", "status", "notes",
    ] as const;
    for (const key of allowed) {
      if (req.body[key] !== undefined) (updates as any)[key] = req.body[key];
    }
    // Recalculate remaining balance
    const newPaid = parseFloat(String(updates.paidAmount ?? existing.paidAmount ?? 0));
    const newDue = parseFloat(String(updates.productAmountDue ?? existing.productAmountDue));
    (updates as any).remainingBalance = (newDue - newPaid).toString();
    (updates as any).updatedAt = new Date();

    const [updated] = await db.update(supplierSettlementsTable).set(updates as any).where(eq(supplierSettlementsTable.id, id)).returning();

    await db.insert(financialAuditLogsTable).values({
      actorId: req.user!.id,
      action: "update_supplier_settlement",
      entityType: "supplier_settlement",
      entityId: String(id),
      oldValue: { status: existing.status, paidAmount: existing.paidAmount },
      newValue: { status: updated.status, paidAmount: updated.paidAmount },
    });

    res.json({ settlement: updated });
  } catch (err) {
    res.status(500).json({ error: "Failed to update supplier settlement" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// SHIPPING CONSOLIDATIONS
// GET/POST /api/admin/shipping-consolidations
// GET      /api/admin/shipping-consolidations/:id
// PATCH    /api/admin/shipping-consolidations/:id
// POST     /api/admin/shipping-consolidations/:id/orders (add orders)
// POST     /api/admin/shipping-consolidations/:id/calculate (compute difference)
// POST     /api/admin/shipping-consolidations/:id/approve
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/shipping-consolidations", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(shippingConsolidationsTable)
      .orderBy(desc(shippingConsolidationsTable.createdAt));
    res.json({ consolidations: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load shipping consolidations" });
  }
});

router.get("/admin/shipping-consolidations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    const [consolidation] = await db
      .select()
      .from(shippingConsolidationsTable)
      .where(eq(shippingConsolidationsTable.id, id));
    if (!consolidation) return res.status(404).json({ error: "Consolidation not found" });

    const orderLinks = await db
      .select()
      .from(shippingConsolidationOrdersTable)
      .where(eq(shippingConsolidationOrdersTable.consolidationId, id));

    res.json({ consolidation, orderLinks });
  } catch (err) {
    res.status(500).json({ error: "Failed to load consolidation" });
  }
});

router.post("/admin/shipping-consolidations", async (req, res) => {
  const {
    shippingPartner, warehouse, route, shipmentId,
    allocationMethod = "chargeable_weight", currency = "USD", notes,
  } = req.body;
  try {
    // Generate consolidation ref
    const count = await db.select({ n: sql<number>`COUNT(*)::int` }).from(shippingConsolidationsTable);
    const ref = `SHIP-${new Date().getFullYear()}-${String((count[0]?.n ?? 0) + 1).padStart(4, "0")}`;

    const [created] = await db.insert(shippingConsolidationsTable).values({
      consolidationRef: ref,
      shippingPartner,
      warehouse,
      route,
      shipmentId,
      allocationMethod,
      currency,
      notes,
      createdBy: req.user!.id,
    }).returning();

    res.status(201).json({ consolidation: created });
  } catch (err) {
    res.status(500).json({ error: "Failed to create shipping consolidation" });
  }
});

router.patch("/admin/shipping-consolidations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    const allowed = [
      "shippingPartner", "warehouse", "route", "shipmentId",
      "totalWeight", "chargeableWeight", "ratePerKg", "additionalCharges",
      "invoiceTotal", "currency", "invoiceDocumentPath", "paymentProofPath",
      "dueDate", "allocationMethod", "surplusPolicy", "shortfallPolicy",
      "paymentStatus", "transactionRef", "notes",
    ];
    const updates: Record<string, any> = { updatedAt: new Date() };
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const [updated] = await db
      .update(shippingConsolidationsTable)
      .set(updates)
      .where(eq(shippingConsolidationsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Consolidation not found" });
    res.json({ consolidation: updated });
  } catch (err) {
    res.status(500).json({ error: "Failed to update consolidation" });
  }
});

// Add orders to a consolidation
router.post("/admin/shipping-consolidations/:id/orders", async (req, res) => {
  const consolidationId = parseInt(req.params.id);
  if (isNaN(consolidationId)) return res.status(400).json({ error: "Invalid ID" });
  const { orders } = req.body as {
    orders: Array<{ orderId: number; packageWeight?: number; chargeableWeight?: number; shippingCollected?: number }>;
  };
  if (!orders?.length) return res.status(400).json({ error: "orders array is required" });
  try {
    const rows = orders.map(o => ({
      consolidationId,
      orderId: o.orderId,
      packageWeight: o.packageWeight ? String(o.packageWeight) : null,
      chargeableWeight: o.chargeableWeight ? String(o.chargeableWeight) : null,
      shippingCollected: o.shippingCollected ? String(o.shippingCollected) : null,
    }));
    const created = await db.insert(shippingConsolidationOrdersTable).values(rows).returning();
    // Recalculate total collected
    const totalCollected = orders.reduce((s, o) => s + (o.shippingCollected ?? 0), 0);
    await db.update(shippingConsolidationsTable)
      .set({ totalShippingCollected: String(totalCollected), updatedAt: new Date() })
      .where(eq(shippingConsolidationsTable.id, consolidationId));
    res.status(201).json({ orderLinks: created });
  } catch (err) {
    res.status(500).json({ error: "Failed to add orders to consolidation" });
  }
});

// Calculate cost allocation across orders
router.post("/admin/shipping-consolidations/:id/calculate", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    const [consolidation] = await db.select().from(shippingConsolidationsTable).where(eq(shippingConsolidationsTable.id, id));
    if (!consolidation) return res.status(404).json({ error: "Consolidation not found" });

    const orderLinks = await db
      .select()
      .from(shippingConsolidationOrdersTable)
      .where(eq(shippingConsolidationOrdersTable.consolidationId, id));

    if (!orderLinks.length) return res.status(400).json({ error: "No orders in this consolidation" });
    if (!consolidation.invoiceTotal) return res.status(400).json({ error: "Invoice total is required for calculation" });

    const invoiceTotal = parseFloat(consolidation.invoiceTotal);
    const method = consolidation.allocationMethod;

    // Calculate allocated cost per order
    const allocated: Array<{ id: number; allocatedCost: number; difference: number }> = [];

    if (method === "equal_split") {
      const perOrder = invoiceTotal / orderLinks.length;
      for (const link of orderLinks) {
        const collected = parseFloat(link.shippingCollected ?? "0");
        allocated.push({ id: link.id, allocatedCost: perOrder, difference: collected - perOrder });
      }
    } else if (method === "chargeable_weight" || method === "actual_weight") {
      const totalWeight = orderLinks.reduce(
        (s, l) => s + parseFloat(method === "chargeable_weight" ? (l.chargeableWeight ?? l.packageWeight ?? "0") : (l.packageWeight ?? "0")),
        0
      );
      for (const link of orderLinks) {
        const w = parseFloat(method === "chargeable_weight" ? (link.chargeableWeight ?? link.packageWeight ?? "0") : (link.packageWeight ?? "0"));
        const share = totalWeight > 0 ? (w / totalWeight) * invoiceTotal : 0;
        const collected = parseFloat(link.shippingCollected ?? "0");
        allocated.push({ id: link.id, allocatedCost: share, difference: collected - share });
      }
    } else {
      // fallback: equal split
      const perOrder = invoiceTotal / orderLinks.length;
      for (const link of orderLinks) {
        const collected = parseFloat(link.shippingCollected ?? "0");
        allocated.push({ id: link.id, allocatedCost: perOrder, difference: collected - perOrder });
      }
    }

    // Update each order link
    for (const a of allocated) {
      await db.update(shippingConsolidationOrdersTable).set({
        allocatedCost: a.allocatedCost.toFixed(4),
        difference: a.difference.toFixed(4),
      }).where(eq(shippingConsolidationOrdersTable.id, a.id));
    }

    const totalCollected = parseFloat(consolidation.totalShippingCollected ?? "0");
    const shippingDifference = totalCollected - invoiceTotal; // positive = surplus, negative = shortfall

    await db.update(shippingConsolidationsTable).set({
      shippingDifference: shippingDifference.toFixed(4),
      settlementStatus: "calculated",
      updatedAt: new Date(),
    }).where(eq(shippingConsolidationsTable.id, id));

    res.json({
      invoiceTotal,
      totalCollected,
      shippingDifference,
      surplusOrShortfall: shippingDifference >= 0 ? "surplus" : "shortfall",
      orderAllocations: allocated,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to calculate shipping allocation" });
  }
});

// Approve settlement
router.post("/admin/shipping-consolidations/:id/approve", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  const { surplusPolicy, shortfallPolicy } = req.body;
  try {
    const [consolidation] = await db.select().from(shippingConsolidationsTable).where(eq(shippingConsolidationsTable.id, id));
    if (!consolidation) return res.status(404).json({ error: "Consolidation not found" });

    const diff = parseFloat(consolidation.shippingDifference ?? "0");
    if (diff > 0 && !surplusPolicy) {
      return res.status(400).json({ error: "surplusPolicy is required when there is a surplus" });
    }
    if (diff < 0 && !shortfallPolicy) {
      return res.status(400).json({ error: "shortfallPolicy is required when there is a shortfall" });
    }

    const [updated] = await db.update(shippingConsolidationsTable).set({
      settlementStatus: "approved",
      surplusPolicy: surplusPolicy ?? consolidation.surplusPolicy,
      shortfallPolicy: shortfallPolicy ?? consolidation.shortfallPolicy,
      approvedBy: req.user!.id,
      approvedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(shippingConsolidationsTable.id, id)).returning();

    await db.insert(financialAuditLogsTable).values({
      actorId: req.user!.id,
      action: "approve_shipping_settlement",
      entityType: "shipping_consolidation",
      entityId: String(id),
      newValue: { settlementStatus: "approved", surplusPolicy, shortfallPolicy, shippingDifference: consolidation.shippingDifference },
      amount: consolidation.invoiceTotal,
      currency: consolidation.currency,
    });

    res.json({ consolidation: updated });
  } catch (err) {
    res.status(500).json({ error: "Failed to approve settlement" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PLATFORM REVENUE
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/platform-revenue", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(platformRevenueTable)
      .orderBy(desc(platformRevenueTable.createdAt));
    const [totalRow] = await db
      .select({ total: sql<string>`COALESCE(SUM(net_amount), 0)::text` })
      .from(platformRevenueTable)
      .where(inArray(platformRevenueTable.status, ["earned", "received"]));
    res.json({ revenue: rows, total: parseFloat(totalRow?.total ?? "0") });
  } catch (err) {
    res.status(500).json({ error: "Failed to load platform revenue" });
  }
});

router.post("/admin/platform-revenue", async (req, res) => {
  const { revenueType, relatedOrderId, grossAmount, taxAmount = 0, processingCost = 0, currency = "USD", status = "earned", notes } = req.body;
  if (!revenueType || !grossAmount) return res.status(400).json({ error: "revenueType and grossAmount are required" });
  try {
    const netAmount = (parseFloat(String(grossAmount)) - parseFloat(String(taxAmount)) - parseFloat(String(processingCost))).toString();
    const [created] = await db.insert(platformRevenueTable).values({
      revenueType,
      relatedOrderId: relatedOrderId ?? null,
      grossAmount: String(grossAmount),
      taxAmount: String(taxAmount),
      processingCost: String(processingCost),
      netAmount,
      currency,
      status,
      recognizedAt: new Date(),
      notes,
      createdBy: req.user!.id,
    }).returning();
    res.status(201).json({ revenue: created });
  } catch (err) {
    res.status(500).json({ error: "Failed to create platform revenue record" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// BUSINESS EXPENSES
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/business-expenses", async (req, res) => {
  try {
    const rows = await db.select().from(businessExpensesTable).orderBy(desc(businessExpensesTable.createdAt));
    const [directRow] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(businessExpensesTable)
      .where(eq(businessExpensesTable.isDirect, true));
    const [opRow] = await db
      .select({ total: sql<string>`COALESCE(SUM(amount), 0)::text` })
      .from(businessExpensesTable)
      .where(eq(businessExpensesTable.isDirect, false));
    res.json({
      expenses: rows,
      totalDirectCosts: parseFloat(directRow?.total ?? "0"),
      totalOperatingExpenses: parseFloat(opRow?.total ?? "0"),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load business expenses" });
  }
});

router.post("/admin/business-expenses", async (req, res) => {
  const { expenseType, description, amount, currency = "USD", expenseDate, isDirect = false, status = "recorded", notes } = req.body;
  if (!expenseType || !description || !amount) return res.status(400).json({ error: "expenseType, description and amount are required" });
  try {
    const [created] = await db.insert(businessExpensesTable).values({
      expenseType,
      description,
      amount: String(amount),
      currency,
      expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      isDirect,
      status,
      notes,
      createdBy: req.user!.id,
    }).returning();
    res.status(201).json({ expense: created });
  } catch (err) {
    res.status(500).json({ error: "Failed to create expense" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// FINANCIAL REPORTS (with filters + CSV export)
// GET /api/admin/finance/reports/:type
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/finance/reports/:type", async (req, res) => {
  const { type } = req.params;
  const { from, to, format } = req.query as { from?: string; to?: string; format?: string };

  const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const toDate = to ? new Date(to) : new Date();

  try {
    let data: any[] = [];

    if (type === "customer_payments") {
      data = await db.select().from(paymentsTable)
        .where(and(gte(paymentsTable.createdAt, fromDate), lte(paymentsTable.createdAt, toDate)))
        .orderBy(desc(paymentsTable.createdAt));
    } else if (type === "supplier_reserve") {
      data = await db.select().from(supplierSettlementsTable)
        .where(and(gte(supplierSettlementsTable.createdAt, fromDate), lte(supplierSettlementsTable.createdAt, toDate)))
        .orderBy(desc(supplierSettlementsTable.createdAt));
    } else if (type === "shipping_reserve") {
      data = await db.select().from(paymentAllocationsTable)
        .where(and(
          eq(paymentAllocationsTable.allocationType, "shipping_reserve"),
          gte(paymentAllocationsTable.createdAt, fromDate),
          lte(paymentAllocationsTable.createdAt, toDate)
        ))
        .orderBy(desc(paymentAllocationsTable.createdAt));
    } else if (type === "shipping_settlement") {
      data = await db.select().from(shippingConsolidationsTable)
        .where(and(gte(shippingConsolidationsTable.createdAt, fromDate), lte(shippingConsolidationsTable.createdAt, toDate)))
        .orderBy(desc(shippingConsolidationsTable.createdAt));
    } else if (type === "agent_commission") {
      data = await db.select().from(agentCommissionRecordsTable)
        .where(and(gte(agentCommissionRecordsTable.createdAt, fromDate), lte(agentCommissionRecordsTable.createdAt, toDate)))
        .orderBy(desc(agentCommissionRecordsTable.createdAt));
    } else if (type === "platform_revenue") {
      data = await db.select().from(platformRevenueTable)
        .where(and(gte(platformRevenueTable.createdAt, fromDate), lte(platformRevenueTable.createdAt, toDate)))
        .orderBy(desc(platformRevenueTable.createdAt));
    } else if (type === "business_expenses") {
      data = await db.select().from(businessExpensesTable)
        .where(and(gte(businessExpensesTable.createdAt, fromDate), lte(businessExpensesTable.createdAt, toDate)))
        .orderBy(desc(businessExpensesTable.createdAt));
    } else if (type === "allocations") {
      data = await db.select().from(paymentAllocationsTable)
        .where(and(gte(paymentAllocationsTable.createdAt, fromDate), lte(paymentAllocationsTable.createdAt, toDate)))
        .orderBy(desc(paymentAllocationsTable.createdAt));
    } else {
      return res.status(400).json({ error: "Unknown report type" });
    }

    if (format === "csv") {
      if (data.length === 0) {
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename="${type}-report.csv"`);
        return res.send("no data");
      }
      const headers = Object.keys(data[0]).join(",");
      const rows = data.map(row =>
        Object.values(row).map(v => {
          const str = v === null || v === undefined ? "" : String(v);
          return str.includes(",") ? `"${str.replace(/"/g, '""')}"` : str;
        }).join(",")
      ).join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="${type}-report.csv"`);
      return res.send(`${headers}\n${rows}`);
    }

    res.json({ type, from: fromDate, to: toDate, count: data.length, data });
  } catch (err) {
    res.status(500).json({ error: "Failed to generate report" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// FINANCIAL AUDIT LOG
// GET /api/admin/finance/audit-log
// ─────────────────────────────────────────────────────────────────────────────
router.get("/admin/finance/audit-log", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(financialAuditLogsTable)
      .orderBy(desc(financialAuditLogsTable.createdAt))
      .limit(200);
    res.json({ auditLog: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load audit log" });
  }
});

export default router;
