---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions, and image request workflow for the Dalbo iyo Faa'iido sourcing app.
---

## Stack
- Monorepo: pnpm workspaces
- Frontend: React + Vite + Wouter + TanStack Query + Tailwind + shadcn/ui (`artifacts/sourcing-app`)
- Backend: Express + Drizzle ORM + PostgreSQL via Supabase (`artifacts/api-server`)
- Auth: Supabase Auth (server-side user creation, `email_confirm: true` to skip rate limits), session via Passport
- Storage: Replit Object Storage (presigned URLs for uploads), served via `/api/storage/objects/:path`
- DB push: `pnpm --filter @workspace/db run push-force` (drizzle-kit, no migration files)
- i18n: custom `t()` helper with Somali/English bilingual strings

## Roles
- `admin`, `staff` — full admin access
- `customer` — default on registration
- `international_sourcing_partner` (ISP) — sourcing partner portal
- `agent` — Somaliland agent portal

## Order statuses (orders table)
pending_review → info_requested → quoted → accepted → payment_submitted → partial_payment → payment_verified → ordered → shipped → delivered | cancelled | cancellation_requested | rejected

## Image Request workflow
- `image_requests` table: id, ref (DYF-XXXX), customerName, phoneNumber, city, quantity, description, status, assignedAgentId (→ agent_profiles.id), assignedIspId (→ users.id), internalNotes, foundProduct, finalPrice, availability, leadTime, linkedUserId (→ users.id, for account linking), createdAt, updatedAt
- `image_request_files`: requestId, objectPath, uploadedBy ("customer"|"isp")
- `image_request_messages`: requestId, senderRole ("admin"|"isp"|"customer"), content, isInternal
- Status values: new → reviewing → assigned → price_being_checked → waiting_for_customer → approved → closed
- Public tracking page: `/track/:ref` (no auth, uses `GET /api/image-requests/:ref`)
- Account linking: registration page has optional phone field; after `register()`, calls `POST /api/image-requests/link` with phoneNumber to connect past requests to the new user id
- Logged-in customers see linked requests in Dalbo Inbox on dashboard (fetches `GET /api/image-requests/my`)
- Admin "Reply to Customer": `POST /api/admin/image-requests/:id/reply` — atomically saves price/currency/leadTime/availability + inserts a public message
- Lightbox: clicking any image in admin detail panel opens fullscreen overlay with download button

## Key route ordering note
`GET /image-requests/my` and `POST /image-requests/link` must be registered BEFORE `GET /image-requests/:ref` in Express to avoid param conflict.

## Admin orders list
`artifacts/sourcing-app/src/pages/admin/orders/index.tsx` fetches both regular orders AND image requests, merges by date descending. Image requests show "Image Request" badge; link to `/admin/image-requests`. Hidden when platform or status filter is active.

## SMTP / email
SMTP vars configured: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_ADMIN_EMAIL. `sendTrackedEmail` helper in `artifacts/api-server/src/lib/send-tracked-email.ts` logs failures without throwing.

## Auth register endpoint
`POST /api/auth/register` — creates user via Supabase Admin API with `email_confirm: true` (no rate limit), upserts local users row, handles agent referral code linking. Does NOT accept phone — phone linking is handled client-side via `POST /api/image-requests/link` after registration.

## Why linkedUserId is plain text (no Drizzle FK)
Avoids circular imports between schema files. The column still works for equality queries. The actual FK constraint at DB level can be added via raw SQL if needed.
