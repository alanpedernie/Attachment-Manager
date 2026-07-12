---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions, payment workflow details.
---

## Stack
- **Monorepo** (pnpm): `artifacts/sourcing-app` (React+Vite), `artifacts/api-server` (Express+Drizzle+PG), `lib/db`, `lib/api-zod`, `lib/api-client-react`
- No codegen — `lib/api-zod` and `lib/api-client-react` are hand-maintained
- After any lib change, rebuild with `pnpm tsc -p tsconfig.json` in each lib, then `pnpm tsc --noEmit` in consuming packages
- **lib/api-client-react/src/generated/api.ts** uses an internal `mkQuery` helper typed as `any` internally to avoid TypeScript unique-symbol declaration emit errors — do NOT add explicit return types to that helper or export intermediate `getXxxQueryOptions` functions (they trigger TS2527/TS2742)

## Auth
- Supabase Auth (ES256 JWKS) — backend verifies JWTs via JWKS endpoint
- Admin user: `abdirizak.adyr@gmail.com`, role=admin in `users` table

## DB schema key facts
- `lib/db/src/schema.ts` — source of truth
- `orders` statuses: `pending_review | info_requested | quoted | accepted | rejected | payment_submitted | partial_payment | payment_verified | ordered | shipped | delivered`
- `payments` statuses: `pending | under_review | confirmed | rejected | partial`
- `payments` new fields: `currency` ("USD"|"SLS"), `payment_method` ("private_zaad"|"business_zaad"), `amount_sent`, `sender_phone`, `sender_name`, `payment_date`, `recipient_confirmed`, `remaining_balance`, `verified_by`, `verified_at`
- `payment_settings` table (single row id=1): `private_zaad_*`, `business_zaad_*`, `usd_to_sls_rate`, `exchange_fee`, `rounding_rule`, `rate_updated_at`, `instructions_en`, `instructions_so`
- `quotations` has `accepted_at` and `accepted_by`

## API routes
- `GET /api/settings/payment` — public, returns PublicPaymentSettings (no secret fields)
- `GET /api/admin/settings/payment` — admin only, full settings row
- `PUT /api/admin/settings/payment` — admin only upsert
- `PATCH /api/admin/orders/:id/payment/verify` — sets status=confirmed, writes verifiedBy/verifiedAt, order→payment_verified
- `PATCH /api/admin/orders/:id/payment/partial` — sets status=partial, writes remainingBalance, order→partial_payment
- `PATCH /api/admin/orders/:id/payment/reject` — sets status=rejected, order→accepted (customer can resubmit)
- `POST /api/orders/:id/payment` — validates order is "accepted"|"partial_payment"; deletes prior rejected payment first; inserts all new fields

## settings route auto-seeds
- `GET /api/admin/settings/payment` triggers `ensureSettingsRow()` on first call — seeds id=1 row with: name=Cabdirisaaq Maxamed Caadur, number=3842995, usdCode=*880*3842995#

## Frontend pages
- `/admin/settings/payment` → `artifacts/sourcing-app/src/pages/admin/settings/payment.tsx` (card form for ZAAD accounts, exchange rate, rounding preview, bilingual instructions)
- Customer order detail (`/orders/:id`) — full multi-currency payment flow: USD vs SLS radio cards, ZAAD instructions with USSD code, SLS conversion preview (rate + rounding), 7-field proof form + recipient confirmation checkbox
- Admin order detail — payment card shows all submitted fields (currency, method, amounts, sender name/phone, date, recipientConfirmed), three action buttons: Confirm / Partial / Reject; partial dialog collects remainingBalance

## Cancellation feature
- DB columns added to `orders`: `cancelled_at`, `cancelled_by_user_id`, `cancellation_reason`, `cancellation_note`, `previous_status`, `had_payment_submitted`
- New statuses: `"cancelled"` (direct) and `"cancellation_requested"` (when payment already submitted)
- `POST /api/orders/:id/cancel` — customer route; 3 tiers: direct cancel, request-only, locked (payment_verified+)
- `PATCH /api/admin/orders/:id/reopen` — admin only; restores `previousStatus` and clears all cancellation fields
- Admin order detail: cancellation info card (reason, note, timestamp, previous status, payment warning), Reopen button in both header and card
- Customer order detail: cancel/request button with reason radio select (6 options) + optional note; cancellation banner when cancelled/requested

## Why mkQuery uses `any` internally
TypeScript TS2527/TS2742 fires when you try to export functions whose return types include `unique symbol` from TanStack Query's `withQueryKey` or `queryOptions`. Inlining `useQuery` calls inside each hook and using `any` only in the private `mkQuery` body eliminates these errors while keeping all public hook signatures fully typed.
