# Stage 10 — CI and Runtime Readiness

## Changes

- Added a GitHub Actions workflow that installs dependencies, runs frontend tests, builds the frontend, runs backend tests, checks backend JavaScript syntax, validates the deployment environment example, and checks Docker Compose configuration.
- Hardened deployment preflight so long placeholder JWT secrets are rejected; CI generates an ephemeral secret for its configuration-only check.
- Changed `/api/health` into a readiness check: it returns HTTP 200 only while Mongoose reports an active database connection, otherwise HTTP 503.
- Added graceful shutdown handling for SIGTERM and SIGINT so the API closes its HTTP server and disconnects Mongoose cleanly.

## Local checks

```bash
npm ci
npm test
npm run build
npm --prefix "backend prof/backend/nurab" ci
npm run test:backend
cp .env.deploy.example .env
# Replace the JWT_SECRET placeholder with a unique random value (at least 32 characters).
npm run deploy:check
```

Docker Compose validation:

```bash
docker compose config --quiet
```

## Important limitations

- GitHub Actions has been configured but has not run against the owner's GitHub repository from this environment.
- Dependency installation timed out in this environment, so the Vite production build could not be verified here.
- No live MongoDB, email, AI, GitHub OAuth/token, Stripe, or hosted deployment credentials were available; external integrations remain unverified end-to-end.
- The health endpoint checks MongoDB connection readiness only. It does not validate third-party provider credentials.
