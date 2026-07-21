import {
  pgTable, text, serial, integer, timestamp, numeric, boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─────────────────────────────────────────────────────────────────────────────
// DISCOUNT CODES / COUPONS
// Promotion engine for percentage, fixed, and event-based discounts.
// ─────────────────────────────────────────────────────────────────────────────
export const discountCodesTable = pgTable("discount_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),             // e.g. WELCOME10, RAMADAN25
  name: text("name").notNull(),                      // display name
  discountType: text("discount_type").notNull(),     // percentage | fixed_amount
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
  scope: text("scope").notNull().default("entire_order"), // entire_order | category | product
  applicableCategories: text("applicable_categories").array(),
  applicableProductIds: integer("applicable_product_ids").array(),
  minOrderAmount: numeric("min_order_amount", { precision: 10, scale: 2 }),
  maxUses: integer("max_uses"),                      // null = unlimited
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  // Promotion type helps with analytics grouping
  promotionType: text("promotion_type").notNull().default("general"), // general | flash_sale | weekend_deal | ramadan | eid | black_friday | new_customer | freeship
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDiscountCodeSchema = createInsertSchema(discountCodesTable).omit({
  id: true, usedCount: true, createdAt: true, updatedAt: true,
});
export type InsertDiscountCode = z.infer<typeof insertDiscountCodeSchema>;
export type DiscountCode = typeof discountCodesTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// DISCOUNT USAGE
// Record every time a coupon is applied to an order.
// ─────────────────────────────────────────────────────────────────────────────
export const discountUsageTable = pgTable("discount_usage", {
  id: serial("id").primaryKey(),
  discountCodeId: integer("discount_code_id").notNull(),
  orderId: integer("order_id"),
  userId: text("user_id").notNull(),
  amountSaved: numeric("amount_saved", { precision: 10, scale: 2 }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DiscountUsage = typeof discountUsageTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// REWARD POINTS LEDGER
// Append-only ledger. Positive = earned, negative = redeemed or expired.
// ─────────────────────────────────────────────────────────────────────────────
export const rewardPointsLedgerTable = pgTable("reward_points_ledger", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  points: integer("points").notNull(), // positive or negative
  transactionType: text("transaction_type").notNull(), // earned_purchase | earned_login | earned_referral | earned_review | earned_first_order | earned_large_order | earned_campaign | redeemed_shipping | redeemed_coupon | redeemed_product | redeemed_priority | expired | adjusted
  referenceId: text("reference_id"),   // orderId, productId, etc.
  referenceType: text("reference_type"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RewardPointsEntry = typeof rewardPointsLedgerTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// DAILY CHECK-INS
// One row per (userId, date). streak is reset if a day is missed.
// Points schedule: Day 1-2=5, Day 3-4=10, Day 5=15, Day 6=20, Day 7=50
// ─────────────────────────────────────────────────────────────────────────────
export const dailyCheckinsTable = pgTable("daily_checkins", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  checkinDate: text("checkin_date").notNull(), // YYYY-MM-DD
  pointsEarned: integer("points_earned").notNull(),
  streakDay: integer("streak_day").notNull().default(1), // 1–7, resets after miss
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DailyCheckin = typeof dailyCheckinsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// PROMO BANNERS
// Admin-controlled homepage banners with start/end dates.
// ─────────────────────────────────────────────────────────────────────────────
export const promoBannersTable = pgTable("promo_banners", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  titleSo: text("title_so"),
  subtitle: text("subtitle"),
  subtitleSo: text("subtitle_so"),
  emoji: text("emoji"),
  badgeColor: text("badge_color").notNull().default("#FF6B35"),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  isActive: boolean("is_active").notNull().default(true),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  displayOrder: integer("display_order").notNull().default(0),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPromoBannerSchema = createInsertSchema(promoBannersTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertPromoBanner = z.infer<typeof insertPromoBannerSchema>;
export type PromoBanner = typeof promoBannersTable.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
// REWARD CONFIG
// Single-row table. Admin sets all thresholds and special offers here.
// Use upsert on id=1 to keep exactly one row.
// ─────────────────────────────────────────────────────────────────────────────
export const rewardConfigTable = pgTable("reward_config", {
  id: serial("id").primaryKey(),
  pointsPerOrderDollar: integer("points_per_order_dollar").notNull().default(10),
  discountThresholdPoints: integer("discount_threshold_points").notNull().default(1000),
  discountPercent: integer("discount_percent").notNull().default(10),
  reducedShippingThresholdPoints: integer("reduced_shipping_threshold_points").notNull().default(500),
  freeShippingThresholdPoints: integer("free_shipping_threshold_points").notNull().default(2000),
  // JSON: { title: string; titleSo: string; emoji: string; description: string }[]
  specialOffers: text("special_offers"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text("updated_by"),
});

export type RewardConfig = typeof rewardConfigTable.$inferSelect;
