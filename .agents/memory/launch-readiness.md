---
name: Launch-readiness features implemented
description: Summary of all launch-prep tasks completed across two sessions, key patterns used, and what remains.
---

## What was built (all tasks completed July 2026)

**Cart & Checkout (#51, #52)**
- `src/lib/cart.ts` — localStorage helpers
- `src/contexts/cart-context.tsx` — CartProvider/useCart; wraps <AuthProvider> in App.tsx
- `src/pages/cart.tsx`, `src/pages/checkout.tsx` — full ZAAD payment flow
- `POST /orders/cart-checkout` in orders.ts — creates order + payment record + emails
- Business ZAAD number: 252639231506 (hardcoded in checkout.tsx)
- "Buy Now" amber button on product detail page — only shown when price > 0

**Agent assignment (#58)**
- `GET /admin/agents-active`, `PATCH /admin/orders/:id/assign-agent` in admin.ts

**Daily digest (#30)**
- `POST /admin/send-digest` in admin.ts — queries stale orders >3 days, emails HTML table
- Send Digest button in admin dashboard (with loading/sent state)

**Applicant additional info (#20)**
- `applicant_response` text column on `agent_applications` (added via raw SQL; drizzle-kit push needs TTY)
- `PATCH /agents/applications/my/respond` in adminAgents.ts — accessible to any authenticated user (intentional: applicants only)

**Local partners page (#62)**
- `local_partners` table in `lib/db/src/schema/business.ts`
- Seeded: Taajka Qalbiga (bridal, slug=taajka-qalbiga) + Cabdiraxman Cafe (slug=cabdiraxman-cafe)
- Routes in `artifacts/api-server/src/routes/partners.ts` — public GET + admin CRUD
- Frontend: `src/pages/partners.tsx` (listing), `src/pages/partner-detail.tsx` (detail)
- Admin: `src/pages/admin/partners.tsx` — create/edit/toggle/delete
- "Our Partners" nav link added to layout.tsx public header (desktop, guests only)
- Admin dashboard quick action "Partners" → /admin/partners

**SEO (#23)**
- `src/hooks/usePageMeta.ts` — sets document.title + OG/Twitter meta
- Hooked into: home, gallery index, gallery product (dynamic), about, faq, contact, agents, rewards

**Other completed**
- WhatsApp 3 contacts (#55) — upserted in API startup
- Admin email notifications (#57) — agent approval/rejection via sendTrackedEmail
- Agent public info page (#59) — marketing page rewrite
- Rewards + TikTok section (#60, #61)
- Save/Favorites guest modal (#53)
- Admin re-send failed email (#27) — POST /admin/email-failures/:id/resend
- Ask for Price (#56) — already working
- Offline form (#8) — already implemented

## Key patterns
- Use raw SQL (`executeSql` or `db.execute`) for schema migrations — drizzle-kit push needs TTY
- `sendTrackedEmail` lives at `../lib/send-tracked-email.js` (relative import in route files)
- Platform column is free-text; "gallery" is a valid value
- `BASE_URL` from Vite env must prefix all API calls in frontend code

## Still open
- #22: Companion mobile app (Expo) — large separate artifact, not started
- #63: Friction audit — blocked by parent task
- #64: Production verification — blocked by parent task
- Phone numbers for Taajka Qalbiga and Cabdiraxman Cafe are placeholder (+252634000000/1) — admin should update via /admin/partners
