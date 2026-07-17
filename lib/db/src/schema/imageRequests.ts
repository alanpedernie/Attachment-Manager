import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Main request table ────────────────────────────────────────────────────────

export const imageRequestsTable = pgTable("image_requests", {
  id: serial("id").primaryKey(),
  // Auto-generated: DYF-XXXX
  ref: text("ref").notNull(),
  // Customer details (no account needed)
  customerName: text("customer_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  city: text("city").notNull(),
  quantity: integer("quantity"),
  description: text("description"),
  // Status
  status: text("status").notNull().default("new"),
  // Assignment (admin-managed)
  assignedAgentId: integer("assigned_agent_id"),   // agent_profiles.id
  assignedIspId: text("assigned_isp_id"),           // users.id
  // Internal admin notes
  internalNotes: text("internal_notes"),
  // ISP-filled sourcing fields (public to customer)
  foundProduct: boolean("found_product"),            // true=found, false=not found, null=pending
  finalPrice: text("final_price"),
  availability: text("availability"),
  leadTime: text("lead_time"),
  // Linked Dalbo account (auto-linked when customer registers with same phone)
  linkedUserId: text("linked_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertImageRequestSchema = createInsertSchema(imageRequestsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertImageRequest = z.infer<typeof insertImageRequestSchema>;
export type ImageRequest = typeof imageRequestsTable.$inferSelect;

// ─── Uploaded files (customer images + ISP response photos) ──────────────────

export const imageRequestFilesTable = pgTable("image_request_files", {
  id: serial("id").primaryKey(),
  requestId: integer("request_id").notNull().references(() => imageRequestsTable.id, { onDelete: "cascade" }),
  objectPath: text("object_path").notNull(),
  uploadedBy: text("uploaded_by").notNull().default("customer"), // "customer" | "isp"
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ImageRequestFile = typeof imageRequestFilesTable.$inferSelect;

// ─── Chat messages ────────────────────────────────────────────────────────────

export const imageRequestMessagesTable = pgTable("image_request_messages", {
  id: serial("id").primaryKey(),
  requestId: integer("request_id").notNull().references(() => imageRequestsTable.id, { onDelete: "cascade" }),
  senderRole: text("sender_role").notNull(), // "admin" | "isp" | "customer"
  content: text("content").notNull(),
  isInternal: boolean("is_internal").notNull().default(false), // true = admin/ISP only
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ImageRequestMessage = typeof imageRequestMessagesTable.$inferSelect;
