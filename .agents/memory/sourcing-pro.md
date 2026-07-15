---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, key architectural decisions and lessons for Dalbo iyo Faa'iido
last_updated: 2026-07-15
---

## Stack
- **Monorepo** (pnpm): `artifacts/sourcing-app` (React + Vite), `artifacts/api-server` (Express + Drizzle + PostgreSQL)
- **Auth**: Supabase Auth (ES256 JWKS). Project ref `ejmjrlmgbjbtcgsmdywp`. Admin: `abdirizak.adyr@gmail.com`
- **Production domain**: `https://dalboiyofaido.com` (Replit deploy, custom domain)
- **Object storage**: Replit-managed GCS via sidecar at `http://127.0.0.1:1106`
- **Production DB**: Replit PostgreSQL (separate from dev DB — same Supabase project for auth)
- **Schema push**: `pnpm --filter @workspace/db run push` (drizzle-kit push, no migrations)
- **Frontend build for dev test**: `PORT=3000 BASE_PATH=/sourcing-app pnpm --filter @workspace/sourcing-app run build`

## User roles
`customer` → `agent_pending` → `agent` | `senior_agent` | `staff` | `admin`

## Agent Application & Approval System (built 2026-07-15)
- Schema: `agent_applications` has `whyAgent`, `edarahabNumber`; `agent_profiles` has `fullName`, `rating` (numeric 3,2)
- Approve flow copies `fullName` from application → profile row
- Public `/api/agents` endpoint (no auth): returns active agents with computed `ordersCompleted`
- Admin `POST /admin/agents/:id/rating` endpoint for admin-controlled ratings
- National ID upload uses presigned URL flow: POST `/api/storage/uploads/request-url` → PUT to uploadURL → store objectPath
- Admin detail page (`/admin/agents/:id`) now returns `application` (original approved application) for "Application" tab
- Frontend: `/agents` public page, updated `/become-agent` form, enhanced admin list with expandable application details, rating dialog on detail page
- `nav.agents` i18n key added; "Wakiillada" link added to customer nav

## Agent System (VERIFIED 2026-07-15)
Full Local Agent / Sales Partner system verified end-to-end in production. All 10 agent tables live in prod DB. 4 new orders columns live in prod.

### API route field contracts (important — test failures came from wrong field names)
- `POST /api/admin/agents/commission/trigger-order` body: `{ orderId, triggerType, totalOrderValue, productValue }` — field is `triggerType` NOT `event`
- `GET /api/admin/agents` response: `{ applications: [...], profiles: [...] }` — key is `profiles` NOT `agents`
- `GET /api/admin/agents/:id` response (before fix): `profile` is Drizzle join result with nested `{ agent_profiles: {...}, users: {...} }` — fixed to explicit flat select post-verification
- `POST /api/admin/agents/applications/:id/approve` response: `{ profile }` NOT `{ agentProfile }` — profile is the new agent_profiles row

### Bugs found and fixed during verification (all 5 require republish to reach production)
1. **Agent dashboard 500** — Stats query used SQL aliases `acl`, `o`, `cr` that don't exist in Drizzle-generated SQL → replaced with full table names (`agent_customer_links`, `orders`, `agent_commission_records`) in `agents.ts:81`
2. **agentSuggestedPrice always null** — Field not destructured from req.body in `POST /agent/orders/assisted` → added to destructuring and `.values()` call
3. **Admin detail profile nesting** — `db.select()` with join returns `{agent_profiles:{}, users:{}}` nested — fixed with explicit column projection in `adminAgents.ts:98`
4. **Commission % calculation 100× too high** — `percentRate` stored as whole number (e.g. 5 = 5%) but `calculateCommission` used it directly as multiplier → fixed: `n(plan.percentRate) / 100` in `commission.ts:65`
5. **Commission records not marked paid after payout approval** — `sql\`id = ANY(${array})\`` Drizzle binding fails for arrays → replaced with `inArray(agentCommissionRecordsTable.id, ids)` in `adminAgents.ts:379`

### Commission trigger flow (production-verified)
- Plan must be active and `commissionTrigger` must match the `triggerType` field sent
- Commission record status flow: `estimated` → `earned` (at trigger) → `approved_for_payout` (admin approves) → `paid` (after payout approval)
- Payout approval marks commission records as paid via `inArray` (fixed)

### Supabase Admin API — getting a JWT for a known user (useful for testing)
```bash
# Generate magic link (returns hashed_token in response body)
LINK_RESP=$(curl -s -X POST "https://$REF.supabase.co/auth/v1/admin/generate_link" \
  -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"type":"magiclink","email":"user@example.com","redirect_to":"https://dalboiyofaido.com"}')
HASHED=$(echo $LINK_RESP | jq -r '.hashed_token')
# Exchange for JWT
JWT=$(curl -s -X POST "https://$REF.supabase.co/auth/v1/verify" \
  -H "apikey: $ANON_KEY" -H "Content-Type: application/json" \
  -d "{\"type\":\"magiclink\",\"token_hash\":\"$HASHED\"}" | jq -r '.access_token')
```

## Key schema facts (production DB)
- `orders.customer_id` (not `user_id`)
- `order_images.object_path` (not `image_path`)
- Registration: `POST /api/auth/register` uses Supabase Admin API with `email_confirm: true`
- Upload URL: `POST /api/storage/uploads/request-url` (requires Bearer JWT)
- `agent_customer_links` has UNIQUE constraint on `customer_id` (one agent per customer)
- `agent_referrals` has UNIQUE constraint on `referred_user_id`
- `agentSuggestedPrice` in orders schema is `numeric` — pass as string "25.00"
- Agent ID format: `DIF-AG-NNNNN` (zero-padded 5 digits, sequential)

## Vite dev proxy (critical)
Add `server.proxy: { '/api': { target: 'http://localhost:8080' } }` to vite.config.ts. Without it, dev-mode `fetch('/api/...')` returns 404.

## Startup user reconciliation
`artifacts/api-server/src/lib/reconcile.ts` — upserts missing Supabase Auth users AND purges orphaned local rows. Runs at server start, non-fatal. Uses `inArray` from drizzle-orm.

## Auth middleware retry
`authMiddleware` retries `getOrCreateUser` up to 3 times (80ms × attempt backoff) for transient DB errors.

## Supabase email domain validation
`resetPasswordForEmail` rejects domains with no MX records. Real email domains (Gmail, Yahoo) work fine.

## Supabase URL config (manual — NOT yet done in prod)
Dashboard → Authentication → URL Configuration: Site URL = `https://dalboiyofaido.com`, add `https://dalboiyofaido.com/**` to Redirect URLs.

## Drizzle ORM pitfalls (learned from production bugs)
- **Never use `db.select()` (no args) with a join** — result is `{ table_name: {...}, other_table: {...} }` nested by table name, not flat. Always use explicit `db.select({ col1: table.col1, ... })`
- **Never use `sql\`id = ANY(${array})\`` for array binding** — use `inArray(table.col, array)` from drizzle-orm instead
- **Raw SQL `sql\`alias.column\`` in select** — aliases only work if you assigned them explicitly; Drizzle uses the actual table name in queries, not shorthand aliases defined in JS variables
