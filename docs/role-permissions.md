# Role × Permission Matrix

Last updated: 2026-07-16

## Roles

| Role | Description |
|------|-------------|
| **Public** | Unauthenticated visitor |
| **Customer** | Registered, logged-in buyer |
| **Agent** | Approved field agent (`agent` or `senior_agent`) |
| **Admin / Staff** | Platform operator (`admin` or `staff`) |

---

## Product / Gallery

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Browse gallery (visible, non-hidden products) | ✅ Read | ✅ Read | ✅ Read | ✅ Read |
| Product detail page (public fields) | ✅ Read | ✅ Read | ✅ Read | ✅ Read |
| Product — supplier cost, margins, commission, internal notes, supplier link/SKU | ❌ | ❌ | ❌ | ✅ Read/Write |
| Save / remove product favorite | ❌ | ✅ Write | ✅ Write | ✅ Write |
| Create / edit / archive product | ❌ | ❌ | ❌ | ✅ Write |
| View hidden / archived products | ❌ | ❌ | ❌ | ✅ Read |
| Product analytics (views, favorites) | ❌ | ❌ | ❌ | ✅ Read |

**Fields always stripped from public/customer/agent responses:**
`supplierName`, `supplierLink`, `supplierSku`, `supplierCost`, `actualShippingCost`, `platformProfit`, `agentCommission`, `shippingReserve`, `internalNotes`

---

## Orders

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| List own orders | ❌ | ✅ Own only | ❌ direct¹ | ✅ All |
| View order detail (public fields) | ❌ | ✅ Own only | ❌ direct¹ | ✅ All |
| View order — supplier name, supplier link, purchased product details | ❌ | ❌ | ❌ | ✅ Read |
| Create order | ❌ | ✅ | ❌ direct | ✅ |
| Create assisted order (for linked customer) | ❌ | ❌ | ✅ Linked customers only | ✅ |
| Add / delete order images | ❌ | ✅ Own only | ❌ direct | ✅ All |
| Send / read order messages | ❌ | ✅ Own only | ❌ direct | ✅ All |
| Accept / reject quotation | ❌ | ✅ Own only | ❌ | ✅ |
| Submit payment | ❌ | ✅ Own only | ❌ | ✅ |
| Update order status / supplier details | ❌ | ❌ | ❌ | ✅ |
| Create quotation | ❌ | ❌ | ❌ | ✅ |
| Verify / reject payment | ❌ | ❌ | ❌ | ✅ |
| Reopen cancelled order | ❌ | ❌ | ❌ | ✅ |
| Request order cancellation | ❌ | ✅ Own only | ❌ | ✅ |

¹ Agents view orders for their linked customers via `/agent/orders` — scoped to agent's customer list only; direct `/orders/:id` is customer-only.

---

## Agent System

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Browse approved agent directory | ✅ | ✅ | ✅ | ✅ |
| View agent public profile | ✅ | ✅ | ✅ | ✅ |
| Submit agent application | ❌ | ✅ (if not already agent) | ❌ (already agent) | ✅ |
| View own application status | ❌ | ✅ Own only | ✅ Own only | ✅ All |
| View own agent profile / plan / agreement | ❌ | ❌ | ✅ Own only | ✅ All |
| View agent dashboard / earnings / payouts | ❌ | ❌ | ✅ Own only | ✅ All |
| View linked customers | ❌ | ❌ | ✅ Own customers only | ✅ All |
| View other agent's customers, revenue, commissions | ❌ | ❌ | ❌ | ✅ |
| Request payout | ❌ | ❌ | ✅ Own only | ✅ |
| Approve / reject application | ❌ | ❌ | ❌ | ✅ |
| Set commission plan | ❌ | ❌ | ❌ | ✅ |
| Suspend / reactivate agent | ❌ | ❌ | ❌ | ✅ |
| Approve payout | ❌ | ❌ | ❌ | ✅ |
| Link customer to agent | ❌ | ❌ | ❌ | ✅ |

---

## Finance (Money Center)

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Money center summary | ❌ | ❌ | ❌ | ✅ |
| Supplier settlements | ❌ | ❌ | ❌ | ✅ |
| Shipping consolidations | ❌ | ❌ | ❌ | ✅ |
| Platform revenue | ❌ | ❌ | ❌ | ✅ |
| Business expenses | ❌ | ❌ | ❌ | ✅ |
| Payment allocations per order | ❌ | ❌ | ❌ | ✅ |
| Finance timeline per order | ❌ | ❌ | ❌ | ✅ |
| Payout batches | ❌ | ❌ | ❌ | ✅ |
| Commission approve / reverse | ❌ | ❌ | ❌ | ✅ |

---

## Users / Admin Controls

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| List all users | ❌ | ❌ | ❌ | ✅ |
| Change user role | ❌ | ❌ | ❌ | ✅ (cannot self-demote) |
| Reset user password | ❌ | ❌ | ❌ | ✅ |

---

## Settings

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Read public payment settings | ✅ | ✅ | ✅ | ✅ |
| Update payment settings | ❌ | ❌ | ❌ | ✅ |
| Branding settings | ❌ | ❌ | ❌ | ✅ |

---

## Discounts & Rewards

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Validate discount code | ❌ | ✅ | ✅ | ✅ |
| View own rewards / check-in | ❌ | ✅ | ✅ | ✅ |
| Create / edit / delete discount codes | ❌ | ❌ | ❌ | ✅ |
| View all rewards / stats | ❌ | ❌ | ❌ | ✅ |

---

## Banners

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Read published banners | ✅ | ✅ | ✅ | ✅ |
| Create / edit / delete banners | ❌ | ❌ | ❌ | ✅ |

---

## File Storage

| Resource | Public | Customer | Agent | Admin / Staff |
|----------|--------|----------|-------|---------------|
| Download public assets (`/storage/public-objects/*`) | ✅ | ✅ | ✅ | ✅ |
| Download private objects (`/storage/objects/*`) | ❌ | ✅ Own objects (ACL) | ✅ Own objects (ACL) | ✅ All |
| Request upload URL | ❌ | ✅ | ✅ | ✅ |

---

## Enforcement Summary

### API Layer (enforced server-side — cannot be bypassed by client)
- Every `/admin/*` route checks `role === "admin" || role === "staff"` and returns **403** otherwise.
- Every `/agent/*` route checks `role ∈ {agent, senior_agent, staff, admin}` and returns **403** otherwise.
- Customer routes (`/orders`, `/orders/:id`, etc.) scope all queries to `customer_id = req.user.id`.
- Agent routes scope all customer/order queries to the agent's own linked customer list.
- Admin-only product fields are never selected in gallery/public queries (excluded at the SQL SELECT level).
- Admin-only order fields are stripped from customer responses in `GET /orders/:id`.
- Private object storage requires authentication; admin/staff bypass ACL, others are subject to per-object ACL check.

### Frontend Layer (defence-in-depth — UX only, not a security boundary)
- `RequireAuth` wrapper redirects unauthenticated users to `/login`.
- `RequireAuth admin` redirects non-admins to `/orders`.
- `RequireAuth agent` redirects non-agents to `/orders`.
- Admin-only fields (costs, margins, commissions) are not rendered in customer or agent page components.
