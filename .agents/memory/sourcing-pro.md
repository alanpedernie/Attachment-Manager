---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, key architectural decisions and lessons for Dalbo iyo Faa'iido
last_updated: 2026-07-14
---

## Stack
- **Monorepo** (pnpm): `artifacts/sourcing-app` (React + Vite), `artifacts/api-server` (Express + Drizzle + PostgreSQL)
- **Auth**: Supabase Auth (ES256 JWKS). Project ref `ejmjrlmgbjbtcgsmdywp`. Admin: `abdirizak.adyr@gmail.com`
- **Production domain**: `https://dalboiyofaido.com` (Replit deploy, custom domain)
- **Object storage**: Replit-managed GCS via sidecar at `http://127.0.0.1:1106`
- **Production DB**: Replit PostgreSQL (separate from dev DB — same Supabase project for auth)
- **Schema push**: `pnpm --filter @workspace/db run push` (drizzle-kit push, no migrations)
- **Frontend build**: `PORT=3000 BASE_PATH=/sourcing-app pnpm --filter @workspace/sourcing-app run build`

## User roles
`customer` → `agent_pending` → `agent` | `senior_agent` | `staff` | `admin`

## Agent System (BUILT 2026-07-14)
Full Local Agent / Sales Partner system is live on dev. Schema: 10 new tables in `lib/db/src/schema/agents.ts` — pushed to DB. 4 new columns on `orders` (isAssisted, assistedByAgentId, sourcingMarket, agentSuggestedPrice).

### New API routes
- `artifacts/api-server/src/routes/agents.ts` — `/agent/*` endpoints (apply, profile, dashboard, customers, orders, assisted order, earnings, payouts, agreement accept, referral)
- `artifacts/api-server/src/routes/adminAgents.ts` — `/admin/agents/*` endpoints (list, approve, reject, suspend, reactivate, upgrade, commission plan, agreement, customer link, payout approval, audit log)
- Commission trigger endpoint: `POST /admin/agents/commission/trigger-order`
- Commission calc engine: `artifacts/api-server/src/lib/commission.ts` (8 models: fixed_per_order, percent_product, percent_total, fixed_per_item, tiered, hybrid, category_based, volume_bonus)

### New frontend pages
- `/become-agent` — application form (public, gated if not logged in)
- `/agent` `/agent/customers` `/agent/orders` `/agent/orders/new` `/agent/earnings` `/agent/payouts` `/agent/agreement` `/agent/referral` — all RequireAuth(agent)
- `/admin/agents` `/admin/agents/:id` — RequireAuth(admin)
- Layout shows `agentNav` for agent/senior_agent/staff roles automatically

### Referral code format
Agent ID: `DIF-AG-00001` — referralCode same as agentId. Registration accepts `agentCode` in body to auto-link customer.

## Key schema facts (production DB)
- `orders.customer_id` (not `user_id`)
- `order_images.object_path` (not `image_path`)
- Registration: `POST /api/auth/register` uses Supabase Admin API with `email_confirm: true` — no email confirmation needed
- Upload URL: `POST /api/storage/uploads/request-url` (requires Bearer JWT)
- agent_customer_links has UNIQUE constraint on `customer_id` (one agent per customer)
- agent_referrals has UNIQUE constraint on `referred_user_id`

## Vite dev proxy (critical)
Add `server.proxy: { '/api': { target: 'http://localhost:8080' } }` to vite.config.ts. Without it, dev-mode `fetch('/api/...')` returns 404. **Why:** Vite dev server doesn't forward to Express by default; production proxy at port 80 hides this.

## Startup user reconciliation
`artifacts/api-server/src/lib/reconcile.ts` — upserts missing Supabase Auth users AND purges orphaned local rows (users deleted from Supabase Auth). Runs at server start, non-fatal. Uses `inArray(usersTable.id, orphanIds)` from drizzle-orm.

## Auth middleware retry
`authMiddleware` retries `getOrCreateUser` up to 3 times (80ms × attempt backoff) for transient DB errors.

## Supabase email domain validation
`resetPasswordForEmail` rejects domains with no MX records. Real email domains (Gmail, Yahoo) work fine.

## Supabase URL config (manual — NOT yet done in prod)
Dashboard → Authentication → URL Configuration: Site URL = `https://dalboiyofaido.com`, add `https://dalboiyofaido.com/**` to Redirect URLs. Required for password-reset links.

## Production DB — agent tables (pending publish)
Agent tables were pushed to dev DB. Before next publish, run `pnpm --filter @workspace/db run push` in the production environment, or note that Replit deploys with the same DATABASE_URL if configured.
