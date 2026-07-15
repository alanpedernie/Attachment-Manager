import {
  pgTable, text, serial, integer, timestamp, numeric, boolean, jsonb
} from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT ALLOCATIONS
// Created when a customer payment is confirmed. Each row represents one
// "bucket" of money from that payment (supplier reserve, shipping reserve, etc.)
// ─────────────────────────────────────────────────────────────────────────────
export const paymentAllocationsTable = pgTable("payment_allocations", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id").notNull(),       // references payments.id
  orderId: integer("order_id").notNull(),            // references orders.id
  quotationId: integer("quotation_id"),              // references quotations.id
  customerId: text("customer_id"),                   // references users.id
  // Type of money bucket
  allocationType: text("allocation_type").notNull(), // supplier_reserve | shipping_reserve | local_delivery_reserve | agent_commission | platform_revenue | processing_fee | other_reserve | refund_dispute_reserve
  amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  // Multi-currency support
  originalAmount: numeric("original_amount", { precision: 18, scale: 4 }),   // amount in customer's original currency
  originalCurrency: text("original_currency"),                                 // e.g. SLS, GBP
  convertedAmount: numeric("converted_amount", { precision: 18, scale: 4 }), // amount converted to base currency (USD)
  // Lifecycle status
  status: text("status").notNull().default("reserved"), // expected | funded | reserved | partially_released | released | paid | reversed | disputed | refunded
  // Who benefits from this allocation
  beneficiaryType: text("beneficiary_type"), // supplier | agent | shipping_partner | platform | customer
  beneficiaryId: text("beneficiary_id"),     // e.g. agent_profile_id or supplier name
  // Release tracking (for when money is actually paid out)
  releasedAt: timestamp("released_at", { withTimezone: true }),
  releasedBy: text("released_by"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PaymentAllocation = typeof paymentAllocationsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// SUPPLIER SETTLEMENTS
// Track payments made to product suppliers for specific orders
// ─────────────────────────────────────────────────────────────────────────────
export const supplierSettlementsTable = pgTable("supplier_settlements", {
  id: serial("id").primaryKey(),
  supplierName: text("supplier_name").notNull(),
  orderIds: integer("order_ids").array(),            // orders included in this settlement
  productAmountDue: numeric("product_amount_due", { precision: 18, scale: 4 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  // Payment details
  paymentMethod: text("payment_method"),             // alibaba | alipay | trade_assurance | mastercard | bank_transfer | other
  alibabaOrderNumber: text("alibaba_order_number"),
  alipayRecipient: text("alipay_recipient"),
  tradeAssuranceRef: text("trade_assurance_ref"),
  mastercardTransactionRef: text("mastercard_transaction_ref"),
  paymentProofPath: text("payment_proof_path"),
  paidAmount: numeric("paid_amount", { precision: 18, scale: 4 }).notNull().default("0"),
  remainingBalance: numeric("remaining_balance", { precision: 18, scale: 4 }),
  paymentDate: timestamp("payment_date", { withTimezone: true }),
  // Status
  status: text("status").notNull().default("awaiting_customer_payment"), // not_due | awaiting_customer_payment | ready_to_pay | partially_paid | paid | disputed | refunded
  notes: text("notes"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SupplierSettlement = typeof supplierSettlementsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// SHIPPING CONSOLIDATIONS
// One consolidated shipment may contain many customer orders
// ─────────────────────────────────────────────────────────────────────────────
export const shippingConsolidationsTable = pgTable("shipping_consolidations", {
  id: serial("id").primaryKey(),
  consolidationRef: text("consolidation_ref").notNull().unique(),  // e.g. SHIP-2026-001
  shippingPartner: text("shipping_partner"),
  warehouse: text("warehouse"),
  route: text("route"),                               // e.g. "China → Somaliland"
  shipmentId: text("shipment_id"),                   // partner's tracking/AWB number
  // Weight
  totalWeight: numeric("total_weight", { precision: 10, scale: 3 }),
  chargeableWeight: numeric("chargeable_weight", { precision: 10, scale: 3 }),
  ratePerKg: numeric("rate_per_kg", { precision: 10, scale: 4 }),
  additionalCharges: numeric("additional_charges", { precision: 18, scale: 4 }).default("0"),
  // Financials
  invoiceTotal: numeric("invoice_total", { precision: 18, scale: 4 }),
  currency: text("currency").notNull().default("USD"),
  invoiceDocumentPath: text("invoice_document_path"),
  paymentProofPath: text("payment_proof_path"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  // Allocation method for splitting cost across orders
  allocationMethod: text("allocation_method").notNull().default("chargeable_weight"), // chargeable_weight | actual_weight | equal_split | fixed_amount | manual | custom
  // Summary after settlement calculation
  totalShippingCollected: numeric("total_shipping_collected", { precision: 18, scale: 4 }),
  shippingDifference: numeric("shipping_difference", { precision: 18, scale: 4 }), // positive = surplus, negative = shortfall
  // Policy decisions (admin sets these after calculating the difference)
  surplusPolicy: text("surplus_policy"),   // reserve_buffer | customer_credit | next_shipment | shipping_margin | manual
  shortfallPolicy: text("shortfall_policy"), // use_buffer | request_customer | platform_covers | agent_covers | manual
  // Status
  paymentStatus: text("payment_status").notNull().default("pending"),    // pending | partially_paid | paid
  settlementStatus: text("settlement_status").notNull().default("draft"), // draft | calculated | approved | paid
  transactionRef: text("transaction_ref"),
  notes: text("notes"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ShippingConsolidation = typeof shippingConsolidationsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// SHIPPING CONSOLIDATION ORDERS (link table)
// Each row represents one order included in a consolidated shipment
// ─────────────────────────────────────────────────────────────────────────────
export const shippingConsolidationOrdersTable = pgTable("shipping_consolidation_orders", {
  id: serial("id").primaryKey(),
  consolidationId: integer("consolidation_id").notNull(), // references shipping_consolidations.id
  orderId: integer("order_id").notNull(),                 // references orders.id
  packageWeight: numeric("package_weight", { precision: 10, scale: 3 }),
  chargeableWeight: numeric("chargeable_weight", { precision: 10, scale: 3 }),
  shippingCollected: numeric("shipping_collected", { precision: 18, scale: 4 }), // customer paid
  allocatedCost: numeric("allocated_cost", { precision: 18, scale: 4 }),          // actual share of invoice
  difference: numeric("difference", { precision: 18, scale: 4 }),                 // collected - allocated_cost
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ShippingConsolidationOrder = typeof shippingConsolidationOrdersTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PLATFORM REVENUE
// Records every recognized platform revenue item
// ─────────────────────────────────────────────────────────────────────────────
export const platformRevenueTable = pgTable("platform_revenue", {
  id: serial("id").primaryKey(),
  revenueType: text("revenue_type").notNull(), // platform_fee | supplier_commission | shipping_margin | premium_agent_subscription | advertising | featured_product | other
  relatedOrderId: integer("related_order_id"),
  relatedPartnerId: text("related_partner_id"),
  grossAmount: numeric("gross_amount", { precision: 18, scale: 4 }).notNull(),
  taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).default("0"),
  processingCost: numeric("processing_cost", { precision: 18, scale: 4 }).default("0"),
  netAmount: numeric("net_amount", { precision: 18, scale: 4 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("expected"), // expected | earned | invoiced | received | reversed | refunded
  recognizedAt: timestamp("recognized_at", { withTimezone: true }),
  receivedAt: timestamp("received_at", { withTimezone: true }),
  notes: text("notes"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PlatformRevenue = typeof platformRevenueTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// BUSINESS EXPENSES
// Operating costs and direct costs of the platform
// ─────────────────────────────────────────────────────────────────────────────
export const businessExpensesTable = pgTable("business_expenses", {
  id: serial("id").primaryKey(),
  expenseType: text("expense_type").notNull(), // hosting | marketing | salary | support | legal | other
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  receiptPath: text("receipt_path"),
  expenseDate: timestamp("expense_date", { withTimezone: true }),
  isDirect: boolean("is_direct").notNull().default(false), // true = direct cost, false = operating expense
  status: text("status").notNull().default("recorded"),     // recorded | paid | disputed
  notes: text("notes"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BusinessExpense = typeof businessExpensesTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PAYOUT BATCHES
// Groups multiple commission records into one payout event
// ─────────────────────────────────────────────────────────────────────────────
export const payoutBatchesTable = pgTable("payout_batches", {
  id: serial("id").primaryKey(),
  batchRef: text("batch_ref").notNull().unique(),   // e.g. PAYOUT-2026-0001
  agentProfileId: integer("agent_profile_id").notNull(),
  totalAmount: numeric("total_amount", { precision: 18, scale: 4 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  commissionIds: integer("commission_ids").array(),  // agent_commission_records.id[]
  payoutMethodId: integer("payout_method_id"),
  status: text("status").notNull().default("pending"), // pending | approved | paid | reversed
  paymentProofPath: text("payment_proof_path"),
  transactionRef: text("transaction_ref"),
  notes: text("notes"),
  requestedAt: timestamp("requested_at", { withTimezone: true }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  approvedBy: text("approved_by"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PayoutBatch = typeof payoutBatchesTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// FINANCIAL AUDIT LOGS
// Immutable append-only audit trail for all financial actions
// ─────────────────────────────────────────────────────────────────────────────
export const financialAuditLogsTable = pgTable("financial_audit_logs", {
  id: serial("id").primaryKey(),
  actorId: text("actor_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(), // payment | allocation | supplier_settlement | shipping_consolidation | platform_revenue | payout_batch
  entityId: text("entity_id").notNull(),
  oldValue: jsonb("old_value"),
  newValue: jsonb("new_value"),
  amount: numeric("amount", { precision: 18, scale: 4 }),
  currency: text("currency"),
  ipAddress: text("ip_address"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FinancialAuditLog = typeof financialAuditLogsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// CURRENCY RATES (manual admin entries, never auto-changed)
// ─────────────────────────────────────────────────────────────────────────────
export const currencyRatesTable = pgTable("currency_rates", {
  id: serial("id").primaryKey(),
  fromCurrency: text("from_currency").notNull(), // DKK | GBP | CNY | AED | TRY | SLS
  toCurrency: text("to_currency").notNull().default("USD"),
  rate: numeric("rate", { precision: 20, scale: 8 }).notNull(),
  source: text("source"),           // admin_manual | bank | exchangerate_api
  rateNote: text("rate_note"),
  validFrom: timestamp("valid_from", { withTimezone: true }).notNull().defaultNow(),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CurrencyRate = typeof currencyRatesTable.$inferSelect;
