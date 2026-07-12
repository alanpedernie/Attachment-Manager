---
name: Sourcing Pro project decisions
description: Key decisions, patterns, and gotchas for the Sourcing Pro import order management app.
---

## Stack
- Frontend: `artifacts/sourcing-app` (React + Vite, preview path `/`)
- Backend: `artifacts/api-server` (Express, port from `$PORT`, prefix `/api`)
- DB: PostgreSQL via Drizzle ORM (`lib/db`)
- Auth: Replit Auth (OIDC) — sessions in DB, cookie `sid`
- Storage: Replit App Storage (GCS presigned URLs) — secrets `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, `PRIVATE_OBJECT_DIR`, `PUBLIC_OBJECT_SEARCH_PATHS`
- Codegen: Orval from `lib/api-spec/openapi.yaml` → `lib/api-client-react` and `lib/api-zod`

## Auth
- `usersTable` in `lib/db/src/schema/auth.ts` has a `role` column (varchar, default `'customer'`). Admin users need `role = 'admin'` set manually in the DB.
- Auth routes template references `ExchangeMobileAuthorizationCodeBody` etc. — these are NOT in the generated api-zod (no mobile endpoints in spec). We inlined a zod schema directly in auth.ts for mobile body validation.
- `role` must be included in the `SessionData.user` object in `routes/auth.ts` when building sessions after login.

## OpenAPI Codegen
- **Do NOT use `format: email` or `format: uri`** in openapi.yaml — Orval generates `zod.email()`/`zod.url()` which fail in zod v3.
- Orval generates `<OperationIdPascalCase>Body`, `<OperationIdPascalCase>Params`, `<OperationIdPascalCase>Response` etc.
- Mobile auth operationIds exist in the spec but were not in scope for the app — mobile schemas aren't generated.

## Lib setup quirks
- `lib/replit-auth-web` and `lib/object-storage-web` need `composite: true` + `emitDeclarationOnly: true` in tsconfig for project references to work.
- `lib/replit-auth-web/src/use-auth.ts` uses `(import.meta as any).env?.BASE_URL` to avoid needing `vite/client` types in a composite lib.
- Root `tsconfig.json` references must include `lib/replit-auth-web` and `lib/object-storage-web`.
- `zod` must be a direct dependency of `artifacts/api-server` if any server file imports it directly.

## Role-based access
- Customers see `/orders`, `/orders/new`, `/orders/:id`
- Admins see `/admin`, `/admin/orders`, `/admin/orders/:id`
- API routes check `req.user.role === 'admin'` for admin endpoints
- Admin-only DB fields: `supplierName`, `supplierLink`, `purchasedProductDetails` — stripped from customer responses

## Order status flow
`pending_review` → `info_requested` → `quoted` → `accepted` / `rejected` → `payment_submitted` → `payment_verified` → `ordered` → `shipped` → `delivered`

**Why:** Admin messaging auto-advances from `pending_review` to `info_requested`. Quotation creation sets `quoted`. Customer accept/reject sets `accepted`/`rejected`. Payment submission sets `payment_submitted`. Admin verify/reject moves to `payment_verified`/back to `accepted`.
