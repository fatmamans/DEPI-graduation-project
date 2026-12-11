# NuraFolio Backend Migration — Progress

## Agreed target

The final application must use the NuraFolio Express + MongoDB Backend for all application features. Supabase source files may remain in the repository temporarily, but no user-facing feature should require a Supabase session, database, Edge Function, or Storage bucket after migration is complete.

## Stage 1 completed — core API integration

- Added environment-based `VITE_API_BASE_URL` support to the shared API client.
- Migrated registration, login, session restoration, current-user lookup, and logout to Backend JWT.
- Migrated profile read/update and portfolio CRUD operations to the Backend.
- Added portfolio duplication and slug availability endpoints.
- Migrated publish/unpublish and public portfolio reads.
- Migrated templates and plan catalog reads.
- Added a basic Backend plan status endpoint and payment-history placeholder.
- Removed Supabase direct reads from the Dashboard header and public portfolio page.
- Added Backend account deletion for free accounts.

## Stage 2 completed — AI generation and CV parsing

- `POST /api/ai/generate` supports template generation, scratch generation, and section regeneration.
- `POST /api/ai/parse-cv` accepts browser-extracted PDF text and returns structured information for review.
- AI output is sanitized against the shared portfolio schema and user facts before a portfolio is saved.
- Backend validates Premium template access and ownership of portfolios used for section regeneration.
- MongoDB atomically enforces monthly quotas and refunds usage after AI failures: Free = 3 generations + 5 CV parses; Premium = 50 generations + 50 CV parses.
- Frontend AI and CV parsing services no longer invoke Supabase Edge Functions.
- AI requires Backend environment variables `AI_API_KEY` and `AI_MODEL`; `AI_BASE_URL` is optional.

## Stage 3 completed — persistent file storage

- Avatar and portfolio image uploads are stored in MongoDB GridFS and served through public image URLs.
- CV PDFs are stored in GridFS with user ownership metadata; private downloads require JWT authentication and verify ownership.
- File types are validated by MIME type and file signatures, with size limits for each upload kind.
- Free-account deletion removes the user's stored GridFS files.
- Frontend upload services and CV view controls now use the Backend storage API.
- Production requires a persistent MongoDB deployment and `PUBLIC_API_BASE_URL` set to the public API base ending in `/api`.
- CV text extraction still uses browser-side PDF.js; scanned/image-only PDFs are not OCR-processed.

## Stage 5 completed — authentication lifecycle and billing migration (configuration required)

- New registrations create unverified accounts and send a 24-hour email verification link through the Resend email API.
- Login blocks accounts explicitly marked unverified; legacy Backend accounts without the new field remain compatible.
- Added resend verification, forgot password, one-hour password reset tokens, and authenticated password changes with current-password verification.
- Password/reset/verification tokens are cryptographically random and stored only as SHA-256 hashes.
- Added Stripe Checkout subscription creation on the Backend; Premium is activated only by verified webhook events, not by the browser return URL.
- Added raw-body Stripe signature verification with timestamp tolerance and event idempotency.
- Added MongoDB payment records and authenticated payment history; subscription status is returned by the plan endpoint.
- Account deletion also removes the user's payment-history records and GridFS files.
- Migrated the Frontend billing and authentication services to the Backend.
- Removed the Supabase client and its npm dependency. No application runtime import in `src/` uses Supabase; historical Supabase migrations and Edge Function source remain archived in the repository.

## Stage 6 completed — notification email delivery

- Publishing confirmations are sent through the Backend email adapter when the user enables `publish_emails`.
- AI generation reminders are sent at 2/3 usage for Free or 80% for Premium; CV parse reminders are sent at 80% of the monthly quota.
- Monthly reminder markers are claimed atomically to prevent duplicate messages under concurrent requests.
- Notification delivery is best-effort and cannot break publishing, AI generation, or CV parsing. Failed delivery is logged and can be retried.

## Remaining before calling the migration fully complete

- Configure Resend (`EMAIL_API_KEY`, `EMAIL_FROM`) and Stripe (`STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_PREMIUM`, `STRIPE_WEBHOOK_SECRET`) in the deployed Backend environment.
- Configure the Stripe webhook endpoint `/api/billing/webhook` for `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, and `customer.subscription.deleted`.
- Verify the full flow with a real persistent MongoDB deployment, a Resend test email, and Stripe test mode before production.
- Remove the archived `supabase/` directory only if the team no longer needs its migration/function history.

## Stage 6 verification

- Root tests: 17/17 passed.
- `node --check` passed for all Backend `.js` and `.cjs` source files.
- Notification email delivery was not exercised against live Resend or MongoDB credentials.

## Verification performed

- `node --test tests/*.test.js`: 17 tests passed.
- `node --check` passed for all Backend JavaScript source files.
- Backend portfolio schema smoke test successfully built a normalized document.
- Frontend production build was not verified because Vite dependencies are not installed in this working environment.
- Live MongoDB/API and live AI provider tests were not run because no private database or AI credentials were supplied.

## Important limitation

This is an intermediate migration milestone. Core app runtime features no longer depend on Supabase, but notification delivery and live provider verification remain outstanding.

## Stage 4 — AI writing tools and GitHub integration

- Integrated the supplied AI and GitHub modules into the existing Express backend (no second server).
- Added authenticated `POST /api/ai/about-me` and `POST /api/ai/project-description` routes while preserving existing `/generate` and `/parse-cv` routes.
- Added authenticated public GitHub repository listing/detail routes under `/api/github`.
- Added frontend service wrappers and Profile page controls to import public repositories and generate About Me/project descriptions.
- Added provider timeout and GitHub cache settings to the Backend environment example.
- Added offline mocked service tests and `AI_GITHUB_INTEGRATION.md`.
- Real AI calls still require valid server-side provider configuration. GitHub endpoints use the public API and do not access private repositories.

## Stage 5 verification

- Root tests: 17/17 passed.
- AI + GitHub integration tests: 28/28 passed.
- `node --check` passed for Backend JavaScript/CommonJS source files.
- Supabase client dependency removed from `package.json` and lockfile; `src/` contains no Supabase runtime imports.
- Frontend production build and live MongoDB/Resend/Stripe flows were not run in this environment.

## Runtime dependency audit (Stage 6)

- No imports of the Supabase client or Supabase runtime APIs remain under `src/`.
- The `supabase/` folder is retained only as historical migration and Edge Function source; it is not imported by the Frontend runtime or mounted by the Express server.
- A remaining comment in `src/lib/portfolioSchema.js` identifies the historical source used for schema synchronization; it is not a runtime dependency.
- Settings account deletion now correctly calls the Backend account-deletion service (fixed an imported-function/local-handler name collision during this audit).
