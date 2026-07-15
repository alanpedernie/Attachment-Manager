---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions, and diaspora agent feature for this app.
---

## Stack
- React + Vite (sourcing-app), Express (api-server), Drizzle ORM, Supabase Auth
- pnpm monorepo: lib/db, lib/api-client-react, artifacts/sourcing-app, artifacts/api-server

## Auth
- `authMiddleware.ts` reads Bearer token from `Authorization` header only (no cookies)
- All raw `fetch()` calls in the frontend MUST use `authedFetch` from `lib/authed-fetch.ts` (not bare fetch) or they get 401
- `customFetch` in `lib/api-client-react/src/custom-fetch.ts` handles auth for generated API client calls — raw fetch bypasses this
- Login error message improved to suggest "use Forgot password?" for unconfirmed accounts
- Reconciler (`artifacts/api-server/src/lib/reconcile.ts`) auto-confirms unconfirmed Supabase accounts on every server restart

## User Roles
`customer`, `agent_pending`, `agent`, `senior_agent`, `staff`, `admin`

## Agent Application Flow
- User submits via POST /api/agent/apply (requires auth)
- On submit, user role set to agent_pending
- Admin approves via POST /admin/agents/applications/:id/approve
- On approval: agent_profiles row created, user role set to agent

## Diaspora Agent Feature (added 2026-07-15)
### New DB columns in agent_applications:
`agent_location_type` (default 'local'), `country_code`, `country_name`, `phone_e164`, `whatsapp_e164`, `service_areas text[]`, `preferred_payout_method`, `connection_to_somaliland`, `payout_country`, `payout_account_holder`
`zaad_number` is now nullable (was NOT NULL — diaspora agents don't have ZAAD)

### New DB columns in agent_profiles:
`agent_location_type`, `country_code`, `country_name`, `phone_e164`, `service_areas text[]`

### New table: agent_customer_role_links
(id, customer_id, agent_profile_id, link_type, linked_at, linked_by, note)

### Frontend components added:
- `artifacts/sourcing-app/src/lib/authed-fetch.ts` — auth-aware fetch wrapper
- `artifacts/sourcing-app/src/components/phone-input.tsx` — country selector (+252/+45/+44) + E.164 normalizer

### become-agent.tsx flow:
1. Type selector (Local 🏠 / Diaspora 🌍) shown first
2. Local: requires ZAAD number, city from SL dropdown
3. Diaspora: optional service areas (SL cities), connection text, payout method
4. Both: PhoneInput with E.164, WhatsApp optional, experience, ID upload, terms

**Why:** zaadNumber was NOT NULL server-side — diaspora applicants don't have ZAAD so it must be nullable and conditionally required (only for local agents). Validated client-side and documented server-side.

**How to apply:** when adding fields to agent application, update: Drizzle schema, API route validation, adminAgents approve handler (copies to profile), admin frontend interface type, and become-agent form.

## Storage
- Files uploaded via presigned PUT URL from /api/storage/uploads/request-url (requires auth)

## Order Statuses
pending → confirmed → dispatched → delivered | cancelled
