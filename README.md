# Cassir POS MVP

Production-quality hiring-task MVP for a multi-tenant POS flow:

Cashier Login -> Product Search -> Cart -> Create Order -> Payment Webhook -> Receipt -> Admin Sales Report

## Stack

- Backend: Node.js, Express, TypeScript, MongoDB with Mongoose
- Frontend: React, TypeScript, Vite
- Cache: Redis
- Auth: JWT
- Local startup: Docker Compose

## Quick Start

```bash
docker compose up --build
```

Services:

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- MongoDB: localhost:27018
- Redis: localhost:6380

The backend container runs the seed script before starting.

## Seeded Users

All seeded users use password `password123`.

Tenant `tenant-a`:

- `cashier@tenant-a.test`
- `admin@tenant-a.test`

Tenant `tenant-b`:

- `cashier@tenant-b.test`
- `admin@tenant-b.test`

## Environment Variables

Backend:

- `PORT`
- `MONGODB_URI`
- `REDIS_URL`
- `JWT_SECRET`
- `PAYMENT_WEBHOOK_SECRET`
- `TENANT_IDS`
- `CORS_ORIGIN`

Frontend:

- `VITE_API_URL`

See [backend/.env.example](backend/.env.example).

## Manual Seed

When running outside Docker:

```bash
cd backend
npm install
npm run seed
```

MongoDB must be running as a replica set because order creation and webhook processing use Mongo transactions.

## API Overview

### Auth

`POST /api/auth/login`

```json
{
  "tenantId": "tenant-a",
  "email": "cashier@tenant-a.test",
  "password": "password123"
}
```

Returns a JWT containing `userId`, `tenantId`, and `role`.

### Products

`GET /api/products?search=coffee&page=1&limit=12`

Requires bearer token. Results are tenant-scoped and return only `_id`, `name`, `salePrice`, and `stock`.

### Orders

`POST /api/orders`

```json
{
  "items": [
    { "productId": "PRODUCT_ID", "quantity": 2 }
  ]
}
```

The client sends only product IDs and quantities. The server re-reads products, uses server-side prices, validates stock, decrements stock with conditional updates inside a transaction, and creates a `pending_payment` order.

### Payment Webhook

`POST /api/webhooks/payment`

Header:

`x-payment-signature: HMAC_SHA256_HEX_OF_RAW_BODY`

Body:

```json
{
  "eventId": "evt_123",
  "tenantId": "tenant-a",
  "orderId": "ORDER_ID",
  "status": "paid"
}
```

Duplicate `eventId` values for the same tenant are idempotent and cause zero side effects.

### Development Payment Helper

`POST /api/dev/pay-order/:orderId`

Requires bearer token. This development-only helper simulates a payment provider by generating a valid webhook payload and HMAC signature, then processing it through the same webhook service used by `POST /api/webhooks/payment`.

Example signature:

```bash
BODY='{"eventId":"evt_123","tenantId":"tenant-a","orderId":"ORDER_ID","status":"paid"}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac 'dev_webhook_secret_change_me' -hex | awk '{print $2}')
curl -X POST http://localhost:4000/api/webhooks/payment \
  -H "content-type: application/json" \
  -H "x-payment-signature: $SIG" \
  -d "$BODY"
```

### Receipt

`GET /api/orders/:id/receipt`

Only paid orders are returned. Cashiers never receive `costPrice` or margin fields.

### Admin Report

`GET /api/reports/sales?from=2026-01-01&to=2026-12-31`

Admin only. Returns total revenue, total margin, order count, top selling products, and whether Redis served the response from cache.

## Local Development

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## Notes

- Tenant isolation is enforced in backend queries.
- Cashiers can create orders and view paid receipts, but cannot access reports.
- Admin report margin is calculated in a single Mongo aggregation pipeline.
- Report cache keys are tenant-scoped and invalidated when a pending order becomes paid.
