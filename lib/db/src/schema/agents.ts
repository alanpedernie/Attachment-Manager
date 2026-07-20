/**
 * Agent / Sales Partner schema
 *
 * New tables only — no existing tables modified here.
 * orders.ts is updated separately to add assisted-order columns.
 */

import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
  numeric,
  boolean,
  jsonb,
  date,
} from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod/v4';
import { usersTable } from './auth';
import { ordersTable } from './orders';

// ---------------------------------------------------------------------------
// Agent Applications — submitted by any logged-in customer
// ---------------------------------------------------------------------------
export const agentApplicationsTable = pgTable('agent_applications', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => usersTable.id),
  fullName: text('full_name').notNull(),
  mobileNumber: text('mobile_number').notNull(),
  /** ZAAD is required for local agents, optional for diaspora agents. */
  zaadNumber: text('zaad_number'),
  whatsappNumber: text('whatsapp_number'),
  email: text('email'),
  city: text('city').notNull(),
  district: text('district'),
  businessName: text('business_name'),
  idDocumentPath: text('id_document_path'),
  edarahabNumber: text('edahab_number'),
  experience: text('experience'),
  whyAgent: text('why_agent'),
  expectedCustomersMonthly: integer('expected_customers_monthly'),
  productCategories: text('product_categories').array(),
  languagesSpoken: text('languages_spoken').array(),
  agreedToTerms: boolean('agreed_to_terms').notNull().default(false),
  agreedToPrivacy: boolean('agreed_to_privacy').notNull().default(false),
  // ── Diaspora / international fields ─────────────────────────────────────
  /** 'local' | 'diaspora' */
  agentLocationType: text('agent_location_type').default('local'),
  /** ISO-like country code: 'SL' | 'DK' | 'GB' */
  countryCode: text('country_code'),
  countryName: text('country_name'),
  /** Normalized E.164 phone number, e.g. +4521363836 */
  phoneE164: text('phone_e164'),
  whatsappE164: text('whatsapp_e164'),
  /** Somaliland cities/communities the diaspora agent will serve */
  serviceAreas: text('service_areas').array(),
  preferredPayoutMethod: text('preferred_payout_method'),
  connectionToSomaliland: text('connection_to_somaliland'),
  payoutCountry: text('payout_country'),
  payoutAccountHolder: text('payout_account_holder'),
  // Admin-managed
  status: text('status').notNull().default('pending'), // pending | approved | rejected | more_info_required
  /**
   * Fine-grained review stage shown to the applicant.
   * submitted → under_review → identity_verification → interview → approved → active
   */
  applicationStage: text('application_stage').notNull().default('submitted'),
  adminNotes: text('admin_notes'),
  /** Applicant's response when status is 'more_info_required' */
  applicantResponse: text('applicant_response'),
  reviewedBy: text('reviewed_by').references(() => usersTable.id),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertAgentApplicationSchema = createInsertSchema(
  agentApplicationsTable,
).omit({
  id: true,
  status: true,
  adminNotes: true,
  reviewedBy: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  // city is required by the DB column but diaspora agents may not have a Somaliland city;
  // allow empty string so the insert proceeds (stored as '' rather than null).
  city: z.string().optional().default(''),
});
export type InsertAgentApplication = z.infer<typeof insertAgentApplicationSchema>;
export type AgentApplication = typeof agentApplicationsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Agent Profiles — created by admin when approving an application
// ---------------------------------------------------------------------------
export const agentProfilesTable = pgTable('agent_profiles', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().unique().references(() => usersTable.id),
  agentId: text('agent_id').notNull().unique(), // DIF-AG-00001
  referralCode: text('referral_code').notNull().unique(), // same as agent_id
  status: text('status').notNull().default('active'), // active | suspended | terminated
  fullName: text('full_name'),
  city: text('city'),
  territory: text('territory'),
  rating: numeric('rating', { precision: 3, scale: 2 }).notNull().default('0'),
  /**
   * Badge tier — computed by admin or auto-assigned based on performance.
   * new_agent | verified | trusted | gold | platinum
   */
  badge: text('badge').notNull().default('new_agent'),
  /** Cached count of completed orders (updated on order completion). */
  ordersCompleted: integer('orders_completed').notNull().default(0),
  /** Cached count of unique customers helped. */
  customersHelped: integer('customers_helped').notNull().default(0),
  /** 'local' | 'diaspora' */
  agentLocationType: text('agent_location_type').default('local'),
  countryCode: text('country_code'),
  countryName: text('country_name'),
  phoneE164: text('phone_e164'),
  serviceAreas: text('service_areas').array(),
  approvedBy: text('approved_by').references(() => usersTable.id),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  suspendedAt: timestamp('suspended_at', { withTimezone: true }),
  suspensionReason: text('suspension_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type AgentProfile = typeof agentProfilesTable.$inferSelect;

// ---------------------------------------------------------------------------
// Agent Agreements — admin creates; agent accepts
// ---------------------------------------------------------------------------
export const agentAgreementsTable = pgTable('agent_agreements', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  title: text('title').notNull(),
  contentHtml: text('content_html').notNull(),
  version: text('version').notNull(),
  startDate: date('start_date'),
  endDate: date('end_date'),
  territory: text('territory'),
  approvedCategories: text('approved_categories').array(),
  cancellationRules: text('cancellation_rules'),
  terminationNoticeDays: integer('termination_notice_days'),
  createdBy: text('created_by').notNull().references(() => usersTable.id),
  // Acceptance record
  status: text('status').notNull().default('pending'), // pending | accepted | rejected | expired
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  acceptedName: text('accepted_name'),
  acceptedIp: text('accepted_ip'),
  acceptedUserAgent: text('accepted_user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type AgentAgreement = typeof agentAgreementsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Agent Customer Links — admin-controlled; one agent per customer
// ---------------------------------------------------------------------------
export const agentCustomerLinksTable = pgTable('agent_customer_links', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  customerId: text('customer_id').notNull().unique().references(() => usersTable.id),
  linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
  linkedBy: text('linked_by').notNull().references(() => usersTable.id),
  note: text('note'),
});

export type AgentCustomerLink = typeof agentCustomerLinksTable.$inferSelect;

// ---------------------------------------------------------------------------
// Agent Customer Role Links — supports multiple agents per customer
// (referral, local_support, diaspora_support)
// ---------------------------------------------------------------------------
export const agentCustomerRoleLinksTable = pgTable('agent_customer_role_links', {
  id: serial('id').primaryKey(),
  customerId: text('customer_id').notNull().references(() => usersTable.id),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  /** referral | local_support | diaspora_support | primary */
  linkType: text('link_type').notNull().default('primary'),
  linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
  linkedBy: text('linked_by').notNull().references(() => usersTable.id),
  note: text('note'),
});

export type AgentCustomerRoleLink = typeof agentCustomerRoleLinksTable.$inferSelect;

// ---------------------------------------------------------------------------
// Agent Referrals — customers who registered via ?agent=CODE
// ---------------------------------------------------------------------------
export const agentReferralsTable = pgTable('agent_referrals', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  referredUserId: text('referred_user_id').notNull().unique().references(() => usersTable.id),
  referralCode: text('referral_code').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type AgentReferral = typeof agentReferralsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Commission Plans — one active plan per agent (admin-managed)
// ---------------------------------------------------------------------------
export const agentCommissionPlansTable = pgTable('agent_commission_plans', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  /**
   * model options:
   *   fixed_per_order   — fixedAmount USD per completed order
   *   percent_product   — percentRate of product value
   *   percent_total     — percentRate of total order value (product + shipping + delivery)
   *   fixed_per_item    — fixedAmount × quantity
   *   tiered            — tiers JSON array
   *   hybrid            — fixedAmount per item + percentRate of product value
   *   category_based    — categoryRates JSON map
   *   volume_bonus      — volumeTiers JSON array (monthly order count → bonus)
   */
  model: text('model').notNull(),
  fixedAmount: numeric('fixed_amount', { precision: 10, scale: 4 }),
  percentRate: numeric('percent_rate', { precision: 6, scale: 4 }), // e.g. 0.0200 = 2%
  percentBase: text('percent_base'), // product_value | total_order_value
  // JSON: [{min_usd: 0, max_usd: 49.99, type: "fixed", value: 1}, ...]
  tiers: jsonb('tiers'),
  // JSON: [{min_orders: 10, bonus_usd: 5}, ...]
  volumeTiers: jsonb('volume_tiers'),
  // JSON: {"bags": {type:"fixed_per_item", value:0.25}, "shoes": {type:"fixed_per_item", value:0.25}}
  categoryRates: jsonb('category_rates'),
  commissionTrigger: text('commission_trigger').notNull().default('payment_confirmed'),
  customTriggerLabel: text('custom_trigger_label'),
  minimumPayout: numeric('minimum_payout', { precision: 10, scale: 2 }).default('0'),
  payoutSchedule: text('payout_schedule').notNull().default('monthly'), // weekly | biweekly | monthly | on_request
  active: boolean('active').notNull().default(true),
  createdBy: text('created_by').notNull().references(() => usersTable.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type AgentCommissionPlan = typeof agentCommissionPlansTable.$inferSelect;

// ---------------------------------------------------------------------------
// Commission Records — one per order per agent
// ---------------------------------------------------------------------------
export const agentCommissionRecordsTable = pgTable('agent_commission_records', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  orderId: integer('order_id')
    .notNull()
    .references(() => ordersTable.id),
  planId: integer('plan_id')
    .notNull()
    .references(() => agentCommissionPlansTable.id),
  status: text('status').notNull().default('estimated'), // estimated | pending_verification | earned | approved_for_payout | paid | reversed | disputed
  amount: numeric('amount', { precision: 10, scale: 4 }).notNull().default('0'),
  model: text('model').notNull(),
  baseValue: numeric('base_value', { precision: 10, scale: 4 }),
  rateApplied: numeric('rate_applied', { precision: 10, scale: 4 }),
  itemCount: integer('item_count'),
  calculationNote: text('calculation_note'),
  earnedAt: timestamp('earned_at', { withTimezone: true }),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  approvedBy: text('approved_by').references(() => usersTable.id),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  reversedAt: timestamp('reversed_at', { withTimezone: true }),
  reversalReason: text('reversal_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type AgentCommissionRecord = typeof agentCommissionRecordsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Payout Methods
// ---------------------------------------------------------------------------
export const agentPayoutMethodsTable = pgTable('agent_payout_methods', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  method: text('method').notNull(), // zaad | edahab | e_maal | premier_bank | dahabshiil | cash
  accountName: text('account_name'),
  accountNumber: text('account_number').notNull(),
  isPrimary: boolean('is_primary').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type AgentPayoutMethod = typeof agentPayoutMethodsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Payouts
// ---------------------------------------------------------------------------
export const agentPayoutsTable = pgTable('agent_payouts', {
  id: serial('id').primaryKey(),
  agentProfileId: integer('agent_profile_id')
    .notNull()
    .references(() => agentProfilesTable.id),
  payoutMethodId: integer('payout_method_id').references(() => agentPayoutMethodsTable.id),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  status: text('status').notNull().default('requested'), // requested | approved | processing | paid | rejected | cancelled
  periodStart: date('period_start'),
  periodEnd: date('period_end'),
  commissionRecordIds: integer('commission_record_ids').array(),
  proofPath: text('proof_path'),
  note: text('note'),
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  approvedBy: text('approved_by').references(() => usersTable.id),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type AgentPayout = typeof agentPayoutsTable.$inferSelect;

// ---------------------------------------------------------------------------
// Audit Logs — immutable record of sensitive actions
// ---------------------------------------------------------------------------
export const auditLogsTable = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorId: text('actor_id').notNull().references(() => usersTable.id),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  oldValue: jsonb('old_value'),
  newValue: jsonb('new_value'),
  note: text('note'),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type AuditLog = typeof auditLogsTable.$inferSelect;
