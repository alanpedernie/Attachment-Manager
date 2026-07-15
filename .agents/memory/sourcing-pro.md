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
`customer`, `agent_pending`, `agent`, `senior_agent`, `staff`, `admin`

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
