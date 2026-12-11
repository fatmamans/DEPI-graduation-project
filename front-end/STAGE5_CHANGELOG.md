# Stage 5 — Authentication lifecycle and Stripe billing

## Frontend
- Registration now waits for email verification instead of creating an authenticated session immediately.
- Login handles unverified accounts and offers resend verification.
- Forgot-password and reset-password screens call the Express API.
- Password changes in Settings require the current password.
- Premium checkout and payment history now use the Express API, not Supabase Functions.

## Backend
- Added email verification, resend verification, forgot/reset password, and authenticated password change endpoints.
- Added secure random one-time tokens, SHA-256 token hashes, and expiration timestamps.
- Added Resend API email adapter.
- Added Stripe Checkout subscription creation and signed raw-body webhook verification.
- Added MongoDB Payment and StripeEvent models for payment history and webhook idempotency.
- Subscription status and renewal/cancellation metadata are exposed through `/api/catalog/me`.
- Account deletion removes payment records and GridFS files for eligible accounts.

## Required environment setup
Set these only in the Backend deployment environment:
- `EMAIL_API_KEY`, `EMAIL_FROM`, `CLIENT_APP_URL`, `PUBLIC_API_BASE_URL`
- `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_PREMIUM`, `STRIPE_WEBHOOK_SECRET`, `SITE_URL`

Configure Stripe webhook URL `/api/billing/webhook` and subscribe to:
- `checkout.session.completed`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Never put provider secrets in Vite environment variables or commit them to Git.

## Known remaining work
- Notification preferences are persisted, but notification email delivery is not implemented yet.
- Live MongoDB, Resend, and Stripe test-mode flows require credentials and deployment configuration and were not run during this offline code migration.
