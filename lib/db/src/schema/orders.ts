import { pgTable, text, serial, integer, timestamp, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  // Authenticated customer — null for guest (image) orders
  customerId: text("customer_id"),
  // Linked gallery product (for product inquiry orders)
  productId: integer("product_id"),
  // Human-readable reference: DYF-XXXX (generated after insert)
  ref: text("ref").unique(),
  // Guest customer details (populated when customerId is null)
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  customerName: text("customer_name"),
  customerCity: text("customer_city"),
  // How the customer wants to receive the quotation: "phone" | "email" | "inbox"
  preferredContact: text("preferred_contact"),
  // Links a guest order to a registered account by phone number or email
  linkedUserId: text("linked_user_id"),
  platform: text("platform").notNull(), // Alibaba | AliExpress | SHEIN | Amazon | Other | image
  status: text("status").notNull().default("pending_review"),
  productName: text("product_name"),
  quantity: integer("quantity").notNull().default(1),
  color: text("color"),
  size: text("size"),
  model: text("model"),
  customerNotes: text("customer_notes"),
  // Agent-assisted order fields
  isAssisted: boolean("is_assisted").notNull().default(false),
  assistedByAgentId: integer("assisted_by_agent_id"), // references agent_profiles.id (no FK to avoid circular dep)
  sourcingMarket: text("sourcing_market"), // China | Dubai | Turkey | Other
  agentSuggestedPrice: numeric("agent_suggested_price", { precision: 10, scale: 2 }),
  // Admin-only internal fields
  supplierName: text("supplier_name"),
  supplierLink: text("supplier_link"),
  purchasedProductDetails: text("purchased_product_details"),
  // International Sourcing Partner assignment
  ispId: text("isp_id"), // references users.id (no FK to keep schema simple)
  internalSourcingNotes: text("internal_sourcing_notes"), // ISP/admin only
  // ISP sourcing result fields (visible to customer on track page)
  foundProduct: boolean("found_product"),
  finalPrice: text("final_price"),
  availability: text("availability"),
  leadTime: text("lead_time"),
  // Cancellation audit fields
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancelledByUserId: text("cancelled_by_user_id"),
  cancellationReason: text("cancellation_reason"),
  cancellationNote: text("cancellation_note"),
  previousStatus: text("previous_status"),
  hadPaymentSubmitted: boolean("had_payment_submitted"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;

export const orderImagesTable = pgTable("order_images", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  objectPath: text("object_path").notNull(),
  // "customer" | "isp" | "admin"
  uploadedBy: text("uploaded_by").notNull().default("customer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOrderImageSchema = createInsertSchema(orderImagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertOrderImage = z.infer<typeof insertOrderImageSchema>;
export type OrderImage = typeof orderImagesTable.$inferSelect;

export const orderMessagesTable = pgTable("order_messages", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull(),
  senderRole: text("sender_role").notNull(), // customer | admin | isp
  isInternal: boolean("is_internal").notNull().default(false), // if true, hidden from customer
  senderName: text("sender_name"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOrderMessageSchema = createInsertSchema(orderMessagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertOrderMessage = z.infer<typeof insertOrderMessageSchema>;
export type OrderMessage = typeof orderMessagesTable.$inferSelect;

export const quotationsTable = pgTable("quotations", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  productPrice: numeric("product_price", { precision: 10, scale: 2 }).notNull(),
  localDelivery: numeric("local_delivery", { precision: 10, scale: 2 }).notNull(),
  shippingEstimate: numeric("shipping_estimate", { precision: 10, scale: 2 }).notNull(),
  serviceFee: numeric("service_fee", { precision: 10, scale: 2 }).notNull(),
  otherCharges: numeric("other_charges", { precision: 10, scale: 2 }),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
  // Financial breakdown fields (v2)
  agentCommissionAmount: numeric("agent_commission_amount", { precision: 10, scale: 2 }),
  paymentProcessingFee: numeric("payment_processing_fee", { precision: 10, scale: 2 }),
  discountAmount: numeric("discount_amount", { precision: 10, scale: 2 }),
  notes: text("notes"),
  status: text("status").notNull().default("pending"), // pending | accepted | rejected
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedBy: text("accepted_by"), // customer user ID who accepted
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQuotationSchema = createInsertSchema(quotationsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertQuotation = z.infer<typeof insertQuotationSchema>;
export type Quotation = typeof quotationsTable.$inferSelect;

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  // Payment method selection
  currency: text("currency").notNull().default("USD"),           // "USD" | "SLS"
  paymentMethod: text("payment_method").notNull().default("private_zaad"), // "private_zaad" | "business_zaad"
  // Transaction details (submitted by customer)
  transactionId: text("transaction_id").notNull(),
  screenshotPath: text("screenshot_path").notNull(),
  amountSent: numeric("amount_sent", { precision: 15, scale: 2 }), // what customer says they sent
  senderPhone: text("sender_phone"),
  senderName: text("sender_name"),
  paymentDate: timestamp("payment_date", { withTimezone: true }),
  recipientConfirmed: boolean("recipient_confirmed").notNull().default(false),
  // Status — pending | under_review | confirmed | rejected | partial
  status: text("status").notNull().default("pending"),
  // Partial payment tracking (set by admin)
  remainingBalance: numeric("remaining_balance", { precision: 10, scale: 2 }),
  // Audit
  verifiedBy: text("verified_by"),   // admin user ID who verified/rejected
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;

// Payment settings — single-row configuration table (id=1 always)
export const paymentSettingsTable = pgTable("payment_settings", {
  id: serial("id").primaryKey(),
  // Private ZAAD
  privateZaadEnabled: boolean("private_zaad_enabled").notNull().default(true),
  privateZaadName: text("private_zaad_name").default("Cabdirisaaq Maxamed Caadur"),
  privateZaadNumber: text("private_zaad_number").default("3842995"),
  privateZaadUsdCode: text("private_zaad_usd_code").default("*880*3842995#"),
  privateZaadSlsCode: text("private_zaad_sls_code"), // USSD code for SLS — configured by admin
  // Business ZAAD
  businessZaadEnabled: boolean("business_zaad_enabled").notNull().default(false),
  businessZaadName: text("business_zaad_name"),
  businessZaadNumber: text("business_zaad_number"),
  businessZaadUsdCode: text("business_zaad_usd_code"),
  businessZaadSlsCode: text("business_zaad_sls_code"),
  // Exchange rate
  usdToSlsRate: numeric("usd_to_sls_rate", { precision: 15, scale: 2 }),
  exchangeFee: numeric("exchange_fee", { precision: 10, scale: 2 }).default("0"),
  roundingRule: text("rounding_rule").default("none"), // "none" | "up_100" | "up_1000" | "nearest_100" | "nearest_1000"
  rateUpdatedAt: timestamp("rate_updated_at", { withTimezone: true }),
  // WhatsApp support number (E.164 digits only, no +, no spaces — stored as e.g. 252633873279)
  whatsappNumber: text("whatsapp_number").default("252633873279"),
  // Gallery product slug — snapshot saved at inquiry time so admin/agent can always link back to the product
  productSlug: text("product_slug"),
  // Instructions
  instructionsEn: text("instructions_en"),
  instructionsSo: text("instructions_so"),
  // Audit
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type PaymentSettings = typeof paymentSettingsTable.$inferSelect;

export const emailFailuresTable = pgTable("email_failures", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id"),
  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  errorMessage: text("error_message").notNull(),
  context: text("context"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type EmailFailure = typeof emailFailuresTable.$inferSelect;

// ── WhatsApp Contacts ────────────────────────────────────────────────────────
// Three configurable support contacts shown in the customer-facing WhatsApp picker.
export const whatsappContactsTable = pgTable("whatsapp_contacts", {
  id: serial("id").primaryKey(),
  nameSo: text("name_so").notNull(),
  nameEn: text("name_en").notNull(),
  number: text("number").notNull(),         // digits only, E.164 without "+"
  enabled: boolean("enabled").notNull().default(true),
  isDefault: boolean("is_default").notNull().default(false),
  region: text("region"),                   // "somaliland" | "denmark" | "global"
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});
export type WhatsAppContact = typeof whatsappContactsTable.$inferSelect;
