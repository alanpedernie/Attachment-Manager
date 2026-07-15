import {
  pgTable, text, serial, integer, timestamp, numeric, boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCTS
// Items admins upload as examples of sourceable goods. Customers understand
// prices are estimates — final price comes from a quotation.
// ─────────────────────────────────────────────────────────────────────────────
export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameSo: text("name_so"),
  // category matches the 11 gallery collections
  category: text("category").notNull(), // new_arrivals | popular | womens_fashion | mens_fashion | shoes | bags | electronics | cosmetics | wedding | home_kitchen | wholesale
  description: text("description"),
  descriptionSo: text("description_so"),
  estimatedChinaPrice: numeric("estimated_china_price", { precision: 10, scale: 2 }),
  estimatedSomalilandPrice: numeric("estimated_somaliland_price", { precision: 10, scale: 2 }),
  estimatedShippingWeight: numeric("estimated_shipping_weight", { precision: 8, scale: 3 }),
  estimatedDeliveryDays: integer("estimated_delivery_days"),
  availableColors: text("available_colors").array(),
  availableSizes: text("available_sizes").array(),
  moq: integer("moq"),
  // Admin-only supplier fields (never sent to customers)
  supplierName: text("supplier_name"),
  supplierCost: numeric("supplier_cost", { precision: 10, scale: 2 }),
  // Visibility / merchandising
  status: text("status").notNull().default("available"), // available | limited | popular | new_arrival | coming_soon
  tags: text("tags").array(), // trending | best_seller | new_arrival | premium | flash_deal | most_ordered | fast_shipping | limited_offer
  isFeatured: boolean("is_featured").notNull().default(false),
  isPinned: boolean("is_pinned").notNull().default(false),
  isHidden: boolean("is_hidden").notNull().default(false),
  isArchived: boolean("is_archived").notNull().default(false),
  displayOrder: integer("display_order").notNull().default(0),
  // Analytics counters (denormalized for fast reads)
  viewCount: integer("view_count").notNull().default(0),
  favoriteCount: integer("favorite_count").notNull().default(0),
  quotationRequestCount: integer("quotation_request_count").notNull().default(0),
  shareCount: integer("share_count").notNull().default(0),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({
  id: true, createdAt: true, updatedAt: true,
  viewCount: true, favoriteCount: true, quotationRequestCount: true, shareCount: true,
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT IMAGES
// Each product can have multiple photos. One is marked as cover.
// ─────────────────────────────────────────────────────────────────────────────
export const productImagesTable = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  objectPath: text("object_path").notNull(),
  isCover: boolean("is_cover").notNull().default(false),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductImage = typeof productImagesTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT FAVORITES
// One row per (user, product) pair. Unique constraint enforced in app logic.
// ─────────────────────────────────────────────────────────────────────────────
export const productFavoritesTable = pgTable("product_favorites", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  productId: integer("product_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductFavorite = typeof productFavoritesTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT VIEWS
// Track per-session views for analytics. userId is nullable for guests.
// ─────────────────────────────────────────────────────────────────────────────
export const productViewsTable = pgTable("product_views", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  productId: integer("product_id").notNull(),
  sessionId: text("session_id"),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductView = typeof productViewsTable.$inferSelect;
