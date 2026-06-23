# Decisions

## Tenant + Role Flow

Login requires `tenantId`, `email`, and `password`. The backend rejects unknown tenant IDs before querying users. On success, the JWT includes `userId`, `tenantId`, and `role`.

Protected routes use JWT middleware first. The middleware verifies the token and confirms the token tenant is in `TENANT_IDS`. Role middleware is applied separately, so cashier routes and admin routes have explicit authorization boundaries.

## Index Strategy

Users use a unique compound index on `{ tenantId, email }` to prevent cross-tenant collisions while allowing the same email pattern in separate tenants.

Products use `{ tenantId, name: "text" }` for tenant-scoped product search and `{ tenantId, stock }` to support stock-aware updates. Orders use `{ tenantId, status, paidAt }` for the sales report match stage and `{ tenantId, cashierId, createdAt }` for cashier history expansion later.

## Client Trust Boundaries

The cart is frontend-only state. Checkout sends only:

- `productId`
- `quantity`

The backend ignores client-side prices, totals, and stock. Order creation re-reads products by `tenantId` and product IDs, then calculates line totals and order totals from database values.

## Oversell Prevention

Order creation runs in a Mongo transaction. Products are re-read inside the transaction, then each stock decrement uses a conditional update:

`{ _id, tenantId, stock: { $gte: quantity } }`

If any product update fails, the transaction throws and no stock changes or order records are committed. This rejects the entire order instead of partially fulfilling it.

## Margin Protection

Orders store `costPrice` on line items so reports can calculate historical margin even if product costs change later.

Cashier-facing order and receipt queries explicitly select only safe fields: product name, quantity, sale price, line total, total amount, and status. `costPrice` and margin are never selected for cashier responses. Margin is exposed only through the admin-only sales report route.

## Webhook Idempotency

Payment webhooks require an HMAC SHA-256 signature over the raw request body. Valid webhook events are inserted into `ProcessedWebhook` with a unique `{ tenantId, eventId }` index inside the same transaction that updates the order.

Duplicate events hit the unique index and return success with `duplicate: true`, without updating the order or invalidating cache. Already-paid orders also produce no additional state transition.

## Missing Tenant Decision

Tenant IDs are configured in `TENANT_IDS` and seeded into MongoDB. JWT middleware rejects missing or unknown tenant IDs before route handlers execute tenant data queries. Login performs the same tenant allowlist check before querying users.

This keeps the "unknown tenant" decision cheap and independent of tenant-owned collections.

## Tradeoffs and Future Improvements

The MVP uses static tenant allowlisting through environment configuration. A larger system could load active tenants into a signed config cache or a separate control-plane database, with explicit activation and suspension states.

Payment webhook payloads are intentionally small. In production, provider-specific event schemas, replay windows, timestamp verification, and secret rotation should be added.

The frontend redirects to receipt immediately after order creation, so the receipt can show a pending-payment error until a webhook arrives. A production POS would show a payment waiting screen with polling or server-sent events.

Report caching uses Redis keys per tenant and date range with broad tenant-level invalidation on new paid orders. Future work could add event-driven invalidation, materialized daily summaries, and more report dimensions.

MongoDB transactions require a replica set, so Docker Compose runs Mongo as a single-node replica set. Production should use a managed multi-node replica set.
