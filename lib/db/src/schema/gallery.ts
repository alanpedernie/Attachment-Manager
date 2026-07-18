import {
  pgTable, text, serial, integer, timestamp, numeric, boolean, primaryKey,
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
  name: text("name"),
  nameSo: text("name_so"),
  // Legacy single-category (kept for backward compat — primary category from product_categories)
  category: text("category"), // new_arrivals | popular | womens_fashion | mens_fashion | shoes | bags | electronics | cosmetics | wedding | home_kitchen | wholesale
  // Auto new-arrivals: products appear under New Arrivals until this timestamp
  newArrivalsUntil: timestamp("new_arrivals_until", { withTimezone: true }),
  description: text("description"),
  descriptionSo: text("description_so"),
  estimatedChinaPrice: numeric("estimated_china_price", { precision: 10, scale: 2 }),
  estimatedSomalilandPrice: numeric("estimated_somaliland_price", { precision: 10, scale: 2 }),
  estimatedShippingWeight: numeric("estimated_shipping_weight", { precision: 8, scale: 3 }),
  estimatedDeliveryDays: integer("estimated_delivery_days"),
  availableColors: text("available_colors").array(),
  availableSizes: text("available_sizes").array(),
  moq: integer("moq"),
  // Admin-only internal business fields (NEVER sent to customers, agents, or public APIs)
  supplierName: text("supplier_name"),
  supplierLink: text("supplier_link"),
  supplierSku: text("supplier_sku"),
  supplierCost: numeric("supplier_cost", { precision: 10, scale: 2 }),
  actualShippingCost: numeric("actual_shipping_cost", { precision: 10, scale: 2 }),
  platformProfit: numeric("platform_profit", { precision: 10, scale: 2 }),
  agentCommission: numeric("agent_commission", { precision: 10, scale: 2 }),
  shippingReserve: numeric("shipping_reserve", { precision: 10, scale: 2 }),
  internalNotes: text("internal_notes"),
  // Visibility / merchandising
  status: text("status").notNull().default("available"), // available | limited | popular | new_arrival | coming_soon
  tags: text("tags").array(), // trending | best_seller | new_arrival | premium | flash_deal | most_ordered | fast_shipping | limited_offer
  isFeatured: boolean("is_featured").notNull().default(false),
  isPinned: boolean("is_pinned").notNull().default(false),
  isHidden: boolean("is_hidden").notNull().default(false),
  isArchived: boolean("is_archived").notNull().default(false),
  displayOrder: integer("display_order").notNull().default(0),
  // Homepage placement controls
  showOnHomepage: boolean("show_on_homepage").notNull().default(false),
  homepageSection: text("homepage_section"), // recommended | new_arrivals | wedding | womens_fashion | trending | premium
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

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT CATEGORIES (many-to-many)
// A product can belong to multiple gallery categories.
// One row is marked is_primary — used for breadcrumbs and primary placement.
// ─────────────────────────────────────────────────────────────────────────────
export const productCategoriesTable = pgTable("product_categories", {
  productId: integer("product_id").notNull(),
  categorySlug: text("category_slug").notNull(),
  isPrimary: boolean("is_primary").notNull().default(false),
}, (t) => [primaryKey({ columns: [t.productId, t.categorySlug] })]);

export type ProductCategory = typeof productCategoriesTable.$inferSelect;
