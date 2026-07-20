---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions, and image request workflow for the Dalbo iyo Faa'iido sourcing app.
---

## Stack
- Monorepo: pnpm workspaces
- Frontend: React + Vite + Wouter + TanStack Query + Tailwind + shadcn/ui (`artifacts/sourcing-app`)
- Backend: Express + Drizzle ORM + PostgreSQL via Supabase (`artifacts/api-server`)
- Auth: Supabase Auth (server-side user creation, `email_confirm: true` to skip rate limits), JWT via Bearer token only (NO cookies/sessions)
- Storage: Replit Object Storage (presigned URLs for uploads), served via `/api/storage/objects/:path`
- DB push: `pnpm --filter @workspace/db run push-force` (drizzle-kit, no migration files)
- i18n: custom `t()` helper with Somali/English bilingual strings

## CRITICAL: Image display — Bearer-token-only auth
The API authenticates via `Authorization: Bearer <token>` ONLY. There are no cookies or sessions.
Plain `<img src="...">` tags ALWAYS return 401 because browsers never send Authorization headers for image requests.

**Solution:** Use `ProtectedImage` component (`artifacts/sourcing-app/src/components/ProtectedImage.tsx`):
- Fetches the image via `authedFetch` (Bearer token)
- Creates a blob URL via `URL.createObjectURL(blob)`
- Renders the `<img>` with the blob URL
- Revokes the blob URL on unmount

**For public pages (track page):** ISP product photos are served via a dedicated public endpoint:
`GET /api/image-requests/:ref/isp-files/:fileId` — no auth required, validates file belongs to the ref and was uploaded by ISP.

**Use ProtectedImage everywhere in the authenticated app.** Never use `<img src="/api/storage/...">` directly.

## Roles
- `admin`, `staff` — full admin access
- `customer` — default on registration
- `international_sourcing_partner` (ISP) — sourcing partner portal
- `agent` — Somaliland agent portal

## Order statuses (full list — orders table)
pending_review → info_requested → quoted → accepted → payment_submitted → partial_payment →
payment_verified → ordered → supplier_preparing → inspection → shipped → in_transit →
arrived → customs → out_for_delivery → delivered | cancelled | cancellation_requested |
rejected | refunded

Status email notifications are triggered via `STATUS_EMAIL_CONFIG` in admin.ts for: ordered,
supplier_preparing, inspection, shipped, in_transit, arrived, customs, out_for_delivery, delivered.

## Product image display
All product images use `object-contain` (NOT `object-cover`) with a white background (`bg-white`).
This ensures full products (dresses, bags, machines) are never cropped.
Applies to: gallery listing cards, homepage product cards, product detail main image + thumbnails,
related product cards.

## WhatsApp multi-contact system
- `whatsapp_contacts` table in `lib/db/src/schema/orders.ts` (exported)
- Three contacts seeded: Somaliland Support, Hargeisa Agent, Denmark & Diaspora
- Public API: `GET /api/settings/whatsapp-contacts` (returns enabled contacts)
- Admin API: `GET /api/admin/settings/whatsapp-contacts`, `PUT /api/admin/settings/whatsapp-contacts/:id`
- `WhatsAppPicker` component: `artifacts/sourcing-app/src/components/WhatsAppPicker.tsx`
  - Exports: `WaContact` (type), `useWaContacts()`, `formatWaDisplay()`, `WhatsAppPicker` (component)
  - Props: `open`, `onOpenChange`, `message` (pre-filled WA text)
- Admin can edit contacts from Admin → Settings → Payment Methods (WaContactsSection)

## paymentSettingsTable — no productSlug
`productSlug` was incorrectly added to `paymentSettingsTable` at some point and caused production 500s.
It has been removed. The column DOES exist on `ordersTable` (for product inquiry orders).
**Why:** productSlug is order-level data (snapshot of gallery slug at inquiry time), not a payment setting.

## Ordering model (inquiry-based, NOT cart-based)
The app is NOT a traditional e-commerce cart. The flow is:
1. Customer submits inquiry (image upload OR gallery product "Ask for Price")
2. Admin/ISP provides quotation
3. Customer accepts quotation
4. Customer submits ZAAD payment proof (screenshot + transaction ID)
5. Admin confirms payment → sourcing begins → shipping → delivery
Mastercard/Visa are shown as "coming soon" — no real gateway integrated.

## Image Request workflow
- `image_requests` table: id, ref (DYF-XXXX), customerName, phoneNumber, city, quantity, description, status, assignedAgentId (→ agent_profiles.id), assignedIspId (→ users.id), internalNotes, foundProduct, finalPrice, availability, leadTime, linkedUserId (→ users.id, for account linking), createdAt, updatedAt
- `image_request_files`: requestId, objectPath, uploadedBy ("customer"|"isp")
- `image_request_messages`: requestId, senderRole ("admin"|"isp"|"customer"), content, isInternal
- Status values: new → reviewing → assigned → price_being_checked → waiting_for_customer → approved → closed
- Public tracking page: `/track/:ref` (no auth, uses `GET /api/image-requests/:ref`)
- ISP photos on track page served via public endpoint `GET /api/image-requests/:ref/isp-files/:fileId`
- Account linking: registration page has optional phone field; after `register()`, calls `POST /api/image-requests/link` with phoneNumber to connect past requests to the new user id
- Logged-in customers see linked requests in Dalbo Inbox on dashboard (fetches `GET /api/image-requests/my`)
- Admin "Reply to Customer": `POST /api/admin/image-requests/:id/reply` — atomically saves price/currency/leadTime/availability + inserts a public message
- Lightbox: clicking any image in admin detail panel opens fullscreen overlay with download button; receives blob URL from ProtectedImage onClick callback

## Key route ordering note
`GET /image-requests/my` and `POST /image-requests/link` must be registered BEFORE `GET /image-requests/:ref` in Express to avoid param conflict.
`GET /image-requests/:ref/isp-files/:fileId` does NOT conflict with `GET /image-requests/:ref` (longer path, different segments).

## Admin orders list
`artifacts/sourcing-app/src/pages/admin/orders/index.tsx` fetches both regular orders AND image requests, merges by date descending. Image requests show "Image Request" badge; link to `/admin/image-requests`. Hidden when platform or status filter is active.

## SMTP / email
SMTP vars configured: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_ADMIN_EMAIL. `sendTrackedEmail` helper in `artifacts/api-server/src/lib/send-tracked-email.ts` logs failures without throwing.

## Auth register endpoint
`POST /api/auth/register` — creates user via Supabase Admin API with `email_confirm: true` (no rate limit), upserts local users row, handles agent referral code linking. Does NOT accept phone — phone linking is handled client-side via `POST /api/image-requests/link` after registration.

## Why linkedUserId is plain text (no Drizzle FK)
Avoids circular imports between schema files. The column still works for equality queries. The actual FK constraint at DB level can be added via raw SQL if needed.

## API TypeScript errors (pre-existing, non-blocking)
The API server builds with esbuild (not tsc). ~213 pre-existing TS errors exist (missing exports like `agentApplicationsTable`, `emailFailuresTable`, and `ispId` column issues in admin routes). These do NOT block the build or runtime. Do not try to fix them unless specifically tasked — they reflect schema/export issues in other parts of the codebase.

## Production schema sync
Production DB schema is managed by Replit's Publish flow (auto-diffs and applies changes).
Do NOT write custom migration scripts or run ALTER TABLE in production manually.
When production is missing a column or table, the fix is: ensure schema is correct in dev, then user Publishes.
Current production gaps (will be fixed on next Publish): `whatsapp_contacts` table, `orders.ref`, `orders.product_slug`.
