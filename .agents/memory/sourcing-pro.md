---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions for this app.
---

## Stack
- Frontend: React + Vite (`artifacts/sourcing-app`, preview path `/`, port from `$PORT`)
- Backend: Express (`artifacts/api-server`, all routes under `/api`)
- Database: PostgreSQL + Drizzle ORM (`lib/db`)
- Auth: **Supabase Auth** — client-side `@supabase/supabase-js`, backend verifies JWTs with `jsonwebtoken` + `SUPABASE_JWT_SECRET`
- File uploads: Replit App Storage (GCS presigned URL flow)
- Codegen: Orval from `lib/api-spec/openapi.yaml` → `lib/api-client-react` + `lib/api-zod`
- Routing: Wouter

## Auth Architecture (Supabase)
- Supabase manages credentials; our local `users` table stores role + display info
- On every authenticated request: `Authorization: Bearer <supabase_access_token>`
- Backend: `artifacts/api-server/src/lib/auth.ts` — `verifySupabaseToken()` + `getOrCreateUser()`
- Backend: `artifacts/api-server/src/middlewares/authMiddleware.ts` — extracts Bearer, verifies JWT, upserts user
- Frontend: `artifacts/sourcing-app/src/lib/supabase.ts` — `createClient`
- Frontend: `artifacts/sourcing-app/src/hooks/useAuth.ts` — wraps `onAuthStateChange`, calls `/api/auth/user` to get role, calls `setAuthTokenGetter`

## Env Var Exposure (important quirk)
- Replit Secrets are named `SUPABASE_URL` and `SUPABASE_ANON_KEY` (no `VITE_` prefix)
- `vite.config.ts` uses `envPrefix: ['VITE_', 'SUPABASE_']` so Vite exposes them as `import.meta.env.SUPABASE_URL` / `import.meta.env.SUPABASE_ANON_KEY`
- Do NOT use `define` to override `import.meta.env.*` keys — Vite's internal env pipeline conflicts with it
- `supabase.ts` reads `import.meta.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL` for forward-compat

**Why:** Using `define: { 'import.meta.env.VITE_SUPABASE_URL': ... }` silently injects empty strings in dev because Vite's own env pipeline processes VITE_* keys first and wins.

## Route Guards
- `artifacts/sourcing-app/src/components/require-auth.tsx` — `<RequireAuth>` (→ /login if unauthed) and `<RequireAuth admin>` (→ /orders if not admin)
- All protected routes wrapped in `App.tsx` with `RequireAuth`

## Roles & Order Status
- `users.role`: `customer` | `admin` — set manually in DB for admins
- Status flow: `pending_review → info_requested → quoted → accepted/rejected → payment_submitted → payment_verified → ordered → shipped → delivered`

## DB Schema
- `lib/db/src/schema/auth.ts` — `usersTable` only (no sessions table; Supabase manages sessions)
- `lib/db/src/schema/orders.ts` — orders, order_images, order_messages, quotations, payments
- Sessions table was removed; Drizzle push applied

## OpenAPI / Codegen
- Spec at `lib/api-spec/openapi.yaml` — OIDC paths (/login, /callback, /logout) removed; only `GET /auth/user` remains
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Components: `AuthorizationHeader` param only (SessionCookie + AuthorizationSessionHeader removed)

## Removed
- `lib/replit-auth-web` — removed from tsconfig references and package deps
- `openid-client` — removed from api-server
- `cookie-parser` — removed from api-server (no cookies used)
- `SESSION_SECRET` — still in Replit Secrets but unused
