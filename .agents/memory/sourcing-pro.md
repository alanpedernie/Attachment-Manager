---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions, and all major features for this app.
---

## Stack
- React + Vite (sourcing-app), Express (api-server), Drizzle ORM, Supabase Auth
- pnpm monorepo: lib/db, lib/api-client-react, artifacts/sourcing-app, artifacts/api-server
- Animations: framer-motion. Routing: wouter. UI: Tailwind v4 + shadcn/ui style (Radix).

## Auth
- `authMiddleware.ts` reads Bearer token from `Authorization` header only (no cookies)
- All raw `fetch()` calls in the frontend MUST use `authedFetch` from `lib/authed-fetch.ts` (not bare fetch) or they get 401
- Login error message improved to suggest "use Forgot password?" for unconfirmed accounts
- Reconciler (`artifacts/api-server/src/lib/reconcile.ts`) auto-confirms unconfirmed Supabase accounts on every server restart

## User Roles
`customer`, `agent_pending`, `agent`, `senior_agent`, `staff`, `admin`, `international_sourcing_partner`

## International Sourcing Partner (ISP) Role
- Role value: `international_sourcing_partner`
- ISP can only see orders where `orders.isp_id = their user ID`
- ISP sees full supplier info (supplierName, supplierLink, purchasedProductDetails, internalSourcingNotes)
- Customers NEVER see supplier info or internal messages
- Messages: `isInternal=true` on `order_messages` → hidden from customers, visible to admin+ISP
- ISP portal: `/isp` (dashboard), `/isp/orders/:id` (detail with sourcing form + chat)
- Admin assigns ISP via: `PATCH /admin/orders/:id/assign-isp` with `{ ispId }`
- Admin lists ISP users via: `GET /admin/isp-users`
- ISP sourcing update: `PATCH /isp/orders/:id/sourcing` (supplierName, supplierLink, purchasedProductDetails, internalSourcingNotes)
- ISP send message: `POST /isp/orders/:id/messages` with `{ content, isInternal }`
- New DB columns: `orders.isp_id`, `orders.internal_sourcing_notes`, `order_messages.is_internal`
- `RequireAuth` now accepts `isp` prop; layout.tsx has `ispNav` for ISP-specific nav items

## Agent Application Flow
- User submits via POST /api/agent/apply (requires auth)
- On submit, user role set to agent_pending
- Admin approves via POST /admin/agents/applications/:id/approve
- On approval: agent_profiles row created, user role set to agent
- Admin sets applicationStage via PATCH /admin/agents/applications/:id/stage
- Applicant views their stage via GET /agent/application (returns applicationStage column)

## Application Stage Tracker
Stages: submitted → under_review → identity_verification → interview (optional) → approved → active
- `applicationStage` column on `agent_applications` (default: 'submitted')
- Admin can update stage via PATCH /admin/agents/applications/:id/stage
- Progress shown in: admin applications card (expanded), and become-agent page (agent_pending users)
- Component: `artifacts/sourcing-app/src/components/application-progress.tsx`

## Agent Badges
Badge tiers (stored in `agent_profiles.badge`): new_agent → verified → trusted → gold → platinum
- Admin sets via PATCH /admin/agents/:id/badge
- Component: `artifacts/sourcing-app/src/components/agent-badge.tsx`
- Shown in: agents directory, leaderboard, agent dashboard, admin agents list, public profile

## Agent Profile — Public
- Route: /agents/:agentId (agentId like DIF-AG-00001)
- QR code links to public profile URL for verification
- API: GET /agents/:agentId (returns only active agents, no auth required)
- Shows: badge, stats (orders/customers/rating), service areas, QR code, member since

## Agent Leaderboard
- Route: /agents/leaderboard
- API: GET /agents/leaderboard (public, no auth)
- 4 tabs: Top Local, Top Diaspora, Highest Rated, Most Orders
- Podium display for top 3 in each tab

## Trust & Safety Page
- Route: /trust-safety
- Static marketing page with 4 sections: review process, fraud policy, payment safety, complaint investigation
- Linked from /agents page header

## Diaspora Agent Feature
### New DB columns in agent_applications:
`agent_location_type` (default 'local'), `country_code`, `country_name`, `phone_e164`, `whatsapp_e164`, `service_areas text[]`, `preferred_payout_method`, `connection_to_somaliland`, `payout_country`, `payout_account_holder`, `application_stage` (default 'submitted')
`zaad_number` is now nullable (was NOT NULL — diaspora agents don't have ZAAD)

### New DB columns in agent_profiles:
`agent_location_type`, `country_code`, `country_name`, `phone_e164`, `service_areas text[]`, `badge` (default 'new_agent'), `orders_completed` (int default 0), `customers_helped` (int default 0)

### New table: agent_customer_role_links
(id, customer_id, agent_profile_id, link_type, linked_at, linked_by, note)

### Frontend components added:
- `artifacts/sourcing-app/src/lib/authed-fetch.ts` — auth-aware fetch wrapper
- `artifacts/sourcing-app/src/components/phone-input.tsx` — country selector (+252/+45/+44) + E.164 normalizer
- `artifacts/sourcing-app/src/components/agent-badge.tsx` — badge tier display
- `artifacts/sourcing-app/src/components/application-progress.tsx` — animated stage tracker

## Storage
- Files uploaded via presigned PUT URL from /api/storage/uploads/request-url (requires auth)

## Order Statuses
pending → confirmed → dispatched → delivered | cancelled

## Money Center (Admin Finance) — 2026-07-15
- 9 finance tables: payment_allocations, supplier_settlements, shipping_consolidations, shipping_consolidation_orders, platform_revenue, business_expenses, payout_batches, financial_audit_logs, currency_rates
- payment_allocations now also stores: quotation_id, customer_id, original_amount, original_currency, converted_amount
- Confirm-allocate endpoint is idempotent: if payment already confirmed AND allocations exist → returns 409 with existing allocations
- Order finance timeline: GET /api/admin/orders/:id/finance-timeline (merges audit logs, allocations, payments, commissions)
- Reserved funds (supplier/shipping/delivery/agent commission) must NEVER appear as platform profit
- Surplus from shipping must not auto-transfer to platform wallet — admin must choose policy

## Product Gallery + Rewards (2026-07-15)
### New schema files
- lib/db/src/schema/gallery.ts: products, product_images, product_favorites, product_views
- lib/db/src/schema/discounts.ts: discount_codes, discount_usage, reward_points_ledger, daily_checkins, promo_banners
### New API routes
- gallery.ts: GET /api/gallery, GET /api/gallery/:slug, POST/DELETE /api/gallery/:id/favorite, GET /api/gallery-favorites
- adminProducts.ts: CRUD /api/admin/products, image management /api/admin/products/:id/images
- discountsRewards.ts: /api/admin/discount-codes (CRUD), /api/discounts/validate, /api/admin/rewards, /api/admin/rewards/award, /api/checkin/status, /api/checkin
- banners.ts: GET /api/banners (public), CRUD /api/admin/banners
### New frontend pages
- /gallery: category tabs, search, product grid, banners strip, favorites
- /gallery/:slug: image carousel, trust builders, request quotation CTA
- /admin/products: full CRUD with image upload, feature/pin/hide/archive
- /admin/discounts: coupon codes CRUD
- /admin/rewards: points stats, award points, daily check-in schedule
- /admin/banners: banner CRUD
### Daily check-in points: Day 1-2=5, Day 3-4=10, Day 5=15, Day 6=20, Day 7=50 (bonus). Reset on miss.
### Supplier fields (supplierName, supplierCost) NEVER exposed to customers in gallery API

## Image Product Requests (2026-07-17)
Anonymous customers upload photos of products from the homepage. No account needed.

### DB tables (lib/db/src/schema/imageRequests.ts)
- `image_requests` — main request (ref, customerName, phoneNumber, city, quantity, description, status, assignedIspId, internalNotes, foundProduct, finalPrice, availability, leadTime)
- `image_request_files` — uploaded files, uploadedBy: "customer" | "isp"
- `image_request_messages` — chat; isInternal=true = admin/ISP only

### Reference format: `DYF-XXXX` (zero-padded id, e.g. DYF-0003)

### Statuses: new → reviewing → assigned → price_being_checked → waiting_for_customer → approved → closed

### API (artifacts/api-server/src/routes/imageRequests.ts)
Public (no auth): POST /image-requests/upload-url, POST /image-requests, GET /image-requests/:ref
Admin: GET/PATCH /admin/image-requests, GET/PATCH /admin/image-requests/:id, POST /admin/image-requests/:id/messages
ISP: GET/PATCH /isp/image-requests, GET /isp/image-requests/:id, PATCH /isp/image-requests/:id/sourcing, POST /isp/image-requests/:id/messages

### Frontend
- Homepage: ImageRequestSection component (bottom Sheet form, client-side Canvas compression, presigned upload)
- Admin: /admin/image-requests (split list+detail panel, status/ISP assignment, messages)
- ISP: /isp/image-requests (assigned requests, sourcing form, customer chat)
- Guard pattern: `if (!requireAdmin(req, res)) return;` inline (not Express middleware)

## New Routes Added (2026-07-15)
- GET /agents/leaderboard (public) — topLocal, topDiaspora, highestRated, mostOrders
- GET /agents/:agentId (public) — active agent public profile
- PATCH /admin/agents/applications/:id/stage — admin updates applicationStage
- PATCH /admin/agents/:id/badge — admin updates badge tier

## Earnings Dashboard
/agent/earnings now shows: Orders, Pending Commission, Paid Commission, Monthly Earnings, Lifetime Earnings, Available for Payout
Monthly earnings computed client-side from commission records filtered to current calendar month.

## QR Code
- Package: react-qr-code (installed in sourcing-app)
- QR code links to /agents/:agentId (public profile)
- Shown in: agent dashboard (own QR card) and public agent profile
