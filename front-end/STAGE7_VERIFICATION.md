# Stage 7 — Integration Verification & Runtime Audit

## Scope

This stage verifies the checked-in migration code and adds repeatable test commands. It does **not** claim a live deployment or provider integration test.

## Results in the available offline environment

| Check | Result | Notes |
|---|---:|---|
| Frontend/root unit tests | PASS — 17/17 | `npm test` |
| AI + GitHub service tests | PASS — 28/28 | `npm run test:backend` from project root, or `npm test` inside `backend prof/backend/nurab` |
| Backend JavaScript syntax | PASS | All `.js` and `.cjs` files under Backend `src/` passed `node --check` |
| Frontend Supabase runtime scan | PASS | No Supabase client/runtime imports under `src/`; one historical schema-sync comment remains |
| ZIP integrity | PASS | Archive was opened and file listing verified after packaging |
| Vite production build | NOT RUN | `npm ci --ignore-scripts --no-audit --no-fund` timed out; Vite executable was not installed |
| MongoDB/API end-to-end | NOT RUN | Requires a configured persistent MongoDB URI and deployed/running Backend |
| Resend email delivery | NOT RUN | Requires valid Resend credentials and sender verification |
| Stripe checkout/webhooks | NOT RUN | Requires Stripe test credentials, configured webhook, and public webhook URL |
| Live AI provider | NOT RUN | Requires a valid server-side AI provider key/model |
| Live GitHub API | NOT RUN | Unit tests use mocked HTTP responses; public GitHub API was not live-tested |

## Added repeatable commands

From the project root:

```bash
npm test
npm run test:backend
npm run test:all
```

Backend-only:

```bash
cd "backend prof/backend/nurab"
npm test
```

## Important integration caveats

- Passing unit/service tests is not proof that MongoDB, Resend, Stripe, or an AI provider is configured correctly.
- Before production, configure the Backend `.env` values from `.env.example` in the hosting provider's secret manager. Never put server secrets in the Vite frontend environment.
- Configure the Stripe webhook to `/api/billing/webhook` and test the required subscription events in Stripe Test Mode.
- Use a persistent MongoDB deployment for user records and GridFS uploads; do not rely on an ephemeral local database for production files.
- Run `npm ci` and `npm run build` from the root in a network-enabled environment before deploying the Frontend.

## Status

Static and automated service verification passed for the available tests. The application is **not yet certified production-ready** until the live provider and browser-level end-to-end checks above are completed.
