# Stage 9 — Deployment Configuration Audit

This stage improves the deployment handoff and validates configuration before containers are started.

## Changes

- Docker Compose now accepts an externally managed `MONGODB_URI` (for example, MongoDB Atlas). If it is blank, the local MongoDB service remains the default.
- Docker Compose now forwards `AI_TIMEOUT_MS`, `GITHUB_TIMEOUT_MS`, and `GITHUB_CACHE_TTL_MS` to the API container.
- `.env.deploy.example` documents the new settings.
- `.dockerignore` excludes backend source, Supabase archive, tests, and documentation from the frontend build context.
- `npm run deploy:check` validates the deployment environment file, JWT secret length and placeholder detection, application URLs, and partial optional-provider configuration.
- Added automated tests for the deployment preflight checker.

## Verify locally

```bash
cp .env.deploy.example .env
# Set JWT_SECRET to a random value of at least 32 characters.
npm run deploy:check
npm run test:all
```

Then, on a Docker-enabled machine:

```bash
docker compose config
docker compose up --build
```

## Boundaries

The preflight checker does not authenticate with MongoDB, Resend, an AI provider, GitHub, or Stripe. Docker images, live services, browser journeys, payment webhooks, and production hosting remain unverified until run with the owner's environment and credentials. Never commit `.env` or place provider secrets in `VITE_*` variables.
