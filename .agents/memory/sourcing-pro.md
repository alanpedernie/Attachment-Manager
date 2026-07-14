---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, key architectural decisions and lessons for Dalbo iyo Faa'iido
---

## Stack
- **Monorepo** (pnpm): `artifacts/sourcing-app` (React + Vite), `artifacts/api-server` (Express + Drizzle + PostgreSQL)
- **Auth**: Supabase Auth (ES256 JWKS). Project ref `ejmjrlmgbjbtcgsmdywp`. Admin: `abdirizak.adyr@gmail.com`
- **Production domain**: `https://dalboiyofaido.com` (Replit deploy, custom domain)
- **Object storage**: Replit-managed GCS via sidecar at `http://127.0.0.1:1106`
- **Production DB**: Replit PostgreSQL (separate from dev DB — same Supabase project for auth)

## Key schema facts (production DB)
- `orders.customer_id` (not `user_id`)
- `order_images.object_path` (not `image_path`)
- Registration: `POST /api/auth/register` uses Supabase Admin API with `email_confirm: true` — no email confirmation needed, user can sign in immediately
- Upload URL: `POST /api/storage/uploads/request-url` (requires Bearer JWT)

## Vite dev proxy (critical)
The Vite dev server has NO proxy for `/api` by default. Without `server.proxy`, the browser's `fetch('/api/...')` hits the Vite dev port (24928) and gets 404. Fixed by adding:
```ts
server: {
  proxy: {
    '/api': { target: 'http://localhost:8080', changeOrigin: false }
  }
}
```
In production the API and static files share the same origin so no proxy is needed. **Why:** The Replit preview proxy at port 80 routes `/api` to the API server, hiding this issue when testing via the preview UI but failing in Playwright localhost tests.

## Startup user reconciliation
`artifacts/api-server/src/lib/reconcile.ts` — `reconcileUsersFromSupabase()` is called at server start. It fetches all Supabase Auth users via Admin API and upserts any missing rows into the local `users` table with `ON CONFLICT DO NOTHING`. This fixes the "missing account in User Management" bug whenever new Supabase auth users exist without a local row. Non-fatal: failure is logged and server continues.
**Why:** Production had 5 users in Supabase Auth with no local users table row — they were invisible to `/admin/users`.

## Auth middleware retry
`authMiddleware` now retries `getOrCreateUser` up to 3 times (80ms × attempt backoff) for transient DB connection errors. **Why:** First-request race conditions on startup can cause "User row missing after upsert" errors.

## Supabase email domain validation
`resetPasswordForEmail` returns 400 "Email address is invalid" for domains with no MX records (e.g. `@dalbotest.com`). Real user domains (Gmail, Yahoo) work. Not a code bug.

## Supabase URL config (manual user action — NOT done yet)
In Supabase Dashboard → Authentication → URL Configuration:
- Set Site URL to `https://dalboiyofaido.com`
- Add `https://dalboiyofaido.com/**` to Additional Redirect URLs
Without this, password-reset email links redirect to wrong domain.

## Deferred: Agent/Sales-Partner feature
Full spec in `attached_assets/Pasted-Create-a-checkpoint-before-making-any-changes-Add-a-com_1784062701838.txt`. Do not start until production cleanup is verified post-publish. Roles: `agent_pending`, `agent`, `senior_agent`, `staff`.
