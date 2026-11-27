# Payment configuration
Modes: `PAYMENT_MODE=sandbox` (default) uses a **local simulator** — not a real gateway. `live` calls real gateways (their own sandbox URLs are fine).
Callbacks go to `/api/payments/callback/{bkash|nagad|sslcommerz}`. The handler ignores browser-supplied status, verifies server-to-server, checks reference and amount, and applies the result once (conditional update + unique `(method, providerTxnId)`).
- **COD**: no setup.
- **SSLCommerz**: `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_BASE_URL` (sandbox: https://sandbox.sslcommerz.com). Register the callback URL for success/fail/cancel/IPN. Verify field names against current docs.
- **bKash** (tokenized checkout): `BKASH_BASE_URL`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`. Verify against current merchant docs.
- **Nagad**: live adapter **not implemented** (`src/services/payment/nagad.ts`).
Statuses: PENDING → PROCESSING → PAID | FAILED | CANCELLED | REFUNDED (REFUNDED is recorded manually).
