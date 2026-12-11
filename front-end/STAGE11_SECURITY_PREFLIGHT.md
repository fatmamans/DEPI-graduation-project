# Stage 11 — Deployment Secret Safety

## What changed

- Deployment preflight now rejects obvious placeholder JWT secrets even when the placeholder is longer than 32 characters.
- `.env.deploy.example` now clearly marks `JWT_SECRET` as a value that must be replaced before deployment.
- The GitHub Actions deployment-configuration job generates a one-run ephemeral JWT secret before running preflight. This secret is only for CI validation and must never be reused in production.
- Added a regression test for long placeholder secrets.

## Verification completed

- Frontend/unit suite: 21 tests passed.
- Backend integration suite: 28 tests passed.
- Deployment preflight regression tests: included in the 21 frontend/root tests.
- Direct Supabase runtime import scan: no Supabase client imports or calls found in `src` or the Express backend source.

## Not verified in this environment

- `npm ci` for the frontend timed out, so `vite` was unavailable and a production build could not be completed here.
- Docker is not available in this environment, so container build/start and `docker compose config` were not run locally.
- GitHub Actions has not yet been run in the owner's GitHub repository.
- Live MongoDB, email, AI provider, GitHub, Stripe, and production hosting still require the owner's provider configuration and live tests.

## Before production

1. Copy `.env.deploy.example` to `.env`.
2. Replace the JWT placeholder with a newly generated unique secret of at least 32 characters.
3. Configure the public application URLs and MongoDB connection string.
4. Add provider credentials only through the deployment platform's secret/environment-variable settings; never commit them or put them in `VITE_*` variables.
5. Run `npm run deploy:check`, then validate and start Docker Compose on a Docker-enabled machine.
