---
name: Sourcing Pro project decisions
description: Stack, auth, storage, roles, order statuses, schema decisions for this app.
---

## Stack
- Frontend: React + Vite (`artifacts/sourcing-app`, preview path `/`, port from `$PORT`)
- Backend: Express (`artifacts/api-server`, all routes under `/api`)
- Database: PostgreSQL + Drizzle ORM (`lib/db`)
- Auth: **Supabase Auth** — client-side `@supabase/supabase-js`, backend verifies JWTs via JWKS/ES256
- File uploads: Replit App Storage (GCS presigned URL flow)
- Codegen: Orval from `lib/api-spec/openapi.yaml` → `lib/api-client-react` + `lib/api-zod`
- Routing: Wouter

## Auth Architecture (Supabase)
- Supabase manages credentials; local `users` table stores role + display info
- On every authenticated request: `Authorization: Bearer <supabase_access_token>`
- Backend: `artifacts/api-server/src/lib/auth.ts` — `verifySupabaseToken()` (async, ES256 JWKS) + `getOrCreateUser()`
- Backend: `artifacts/api-server/src/middlewares/authMiddleware.ts` — extracts Bearer, awaits verifySupabaseToken, upserts user
- Frontend: `artifacts/sourcing-app/src/lib/supabase.ts` — `createClient` with `persistSession`, `autoRefreshToken`, `detectSessionInUrl`
- Frontend: `artifacts/sourcing-app/src/contexts/auth-context.tsx` — `AuthProvider` (single shared state), `useAuth` hook
- Frontend: `artifacts/sourcing-app/src/hooks/useAuth.ts` — thin re-export from auth-context

## CRITICAL: Supabase uses ES256, not HS256
Newer Supabase projects sign JWTs with **ES256 (ECDSA/P-256)**, not HS256.
- `SUPABASE_JWT_SECRET` is irrelevant — it cannot verify EC-signed tokens
- Backend MUST fetch the public key from JWKS: `https://{ref}.supabase.co/auth/v1/.well-known/jwks.json`
- Use `createPublicKey({ key: ecKey, format: 'jwk' })` + `jwt.verify(token, publicKey, { algorithms: ['ES256'] })`
- `verifySupabaseToken` is now **async** because of the JWKS fetch; `authMiddleware` must `await` it
- JWKS is cached in a module-level Promise; reset on error so next request retries

**Why:** Using `jwt.verify(token, symmetricSecret)` against an ES256 token throws `invalid algorithm`. The catch block silently discards the error and treats every request as unauthenticated → `fetchProfile` always returns null → RequireAuth always redirects to /login.

## Auth Context (singleton pattern)
- `AuthProvider` holds one shared `user` + `isLoading` state for the whole app
- Initializes with `supabase.auth.getSession()` on mount; subscribes to `onAuthStateChange`
- `isLoading` stays true until initial check + profile fetch complete — RequireAuth waits
- `login()` eagerly fetches profile and calls `setUser()` before returning, so navigation to /orders works without a race
- App.tsx wraps everything: `<QueryClientProvider><AuthProvider>...</AuthProvider></QueryClientProvider>`

**Why:** Plain hook approach gave each component its own independent state. RequireAuth mounting fresh after navigation would see user=null briefly even after successful login, causing redirect loop.

## Env Var Exposure (important quirk)
- Replit Secrets are named `SUPABASE_URL` and `SUPABASE_ANON_KEY` (no `VITE_` prefix)
- `vite.config.ts` uses `envPrefix: ['VITE_', 'SUPABASE_']` so Vite exposes them as `import.meta.env.SUPABASE_URL` / `SUPABASE_ANON_KEY`
- Do NOT use `define` to override `import.meta.env.*` keys — Vite's internal env pipeline conflicts with it
- `supabase.ts` strips path from SUPABASE_URL with `new URL(rawUrl).origin` (secret was set to `.../rest/v1/`)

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
- Spec at `lib/api-spec/openapi.yaml` — OIDC paths removed; only `GET /auth/user` remains
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Components: `AuthorizationHeader` param only

## Removed
- `lib/replit-auth-web` — removed from tsconfig references and package deps
- `openid-client` — removed from api-server (was for Replit OIDC)
- `cookie-parser` — removed from api-server (no cookies used)
- `SESSION_SECRET` — still in Replit Secrets but unused
