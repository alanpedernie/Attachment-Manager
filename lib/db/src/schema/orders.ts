import { pgTable, text, serial, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  platform: text("platform").notNull(), // Alibaba | AliExpress | SHEIN | Amazon | Other
  status: text("status").notNull().default("pending_review"),
  productName: text("product_name"),
  quantity: integer("quantity").notNull().default(1),
  color: text("color"),
  size: text("size"),
  model: text("model"),
  customerNotes: text("customer_notes"),
  // Admin-only internal fields
  supplierName: text("supplier_name"),
  supplierLink: text("supplier_link"),
  purchasedProductDetails: text("purchased_product_details"),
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
  senderRole: text("sender_role").notNull(), // customer | admin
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
  transactionId: text("transaction_id").notNull(),
  screenshotPath: text("screenshot_path").notNull(),
  status: text("status").notNull().default("pending"), // pending | verified | rejected
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
