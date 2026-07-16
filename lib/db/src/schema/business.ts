import { pgTable, serial, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/**
 * Business types supported by the "Start Your Dream Business" feature.
 * Extend this array to add more categories — no other code changes required.
 */
export const BUSINESS_TYPES = [
  "grocery_shop",
  "restaurant",
  "cafe",
  "clothing_shop",
  "beauty_salon",
  "barber",
  "electronics",
  "farm",
  "livestock",
  "other",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, { so: string; en: string }> = {
  grocery_shop:  { so: "Dukaan Raashiin",        en: "Grocery Shop" },
  restaurant:    { so: "Makhaayadda",             en: "Restaurant" },
  cafe:          { so: "Kafeedhka",               en: "Cafe" },
  clothing_shop: { so: "Dukaan Dharka",           en: "Clothing Shop" },
  beauty_salon:  { so: "Beauty Salon",            en: "Beauty Salon" },
  barber:        { so: "Xiriidhka",               en: "Barber" },
  electronics:   { so: "Elektarooniks",           en: "Electronics" },
  farm:          { so: "Beer / Beeraha",           en: "Farm" },
  livestock:     { so: "Xoolaha",                 en: "Livestock" },
  other:         { so: "Kale",                    en: "Other" },
};

/**
 * business_requests — stores entrepreneur sourcing requests.
 *
 * Design notes:
 * - `status` is a plain text column to keep migrations simple.
 *   Allowed values: "pending" | "reviewing" | "contacted" | "closed"
 * - `adminNotes` is admin-only; never expose this to the customer API.
 * - `budgetUsd` is stored as a decimal string (Drizzle numeric).
 */
export const businessRequestsTable = pgTable("business_requests", {
  id:           serial("id").primaryKey(),
  customerId:   text("customer_id").notNull(),        // Supabase auth user ID
  businessType: text("business_type").notNull(),      // one of BUSINESS_TYPES
  budgetUsd:    numeric("budget_usd", { precision: 12, scale: 2 }).notNull(),
  description:  text("description").notNull(),
  status:       text("status").notNull().default("pending"),
  adminNotes:   text("admin_notes"),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBusinessRequestSchema = createInsertSchema(businessRequestsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  adminNotes: true,
});

export type InsertBusinessRequest = z.infer<typeof insertBusinessRequestSchema>;
export type BusinessRequest = typeof businessRequestsTable.$inferSelect;
