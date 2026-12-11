# Stage 8 — Containerized Deployment Preparation

This stage adds a reproducible Docker deployment layout. It does not deploy the app to a public host and does not verify third-party credentials.

## Included

- Root `Dockerfile`: builds the Vite frontend and serves it with Nginx.
- `deploy/nginx/default.conf`: SPA fallback plus same-origin `/api/` reverse proxy to Express.
- `backend prof/backend/nurab/Dockerfile`: production Node.js image for the API.
- `docker-compose.yml`: MongoDB, Backend, and Frontend services with health checks and a persistent MongoDB volume.
- `.env.deploy.example`: deployment environment template.

## Run locally with Docker Compose

1. Install Docker Desktop (or Docker Engine with the Compose plugin).
2. Copy `.env.deploy.example` to `.env`.
3. Replace `JWT_SECRET` with a long random value. Keep provider keys empty unless you have configured those providers.
4. From the project root run:

   ```bash
   docker compose up --build
   ```

5. Open `http://localhost:8080`.
6. Check the API through `http://localhost:8080/api/health`.
7. Stop with `docker compose down`. Keep the MongoDB volume; do not use `docker compose down -v` unless you intentionally want to delete the database and uploaded files.

## Before public production deployment

- Use a managed MongoDB deployment with backups and a persistent storage policy. The Compose MongoDB volume is for local/test use, not a substitute for managed production backups.
- Set `CLIENT_URL`, `CLIENT_APP_URL`, `PUBLIC_API_BASE_URL`, and `SITE_URL` to the real HTTPS domain(s).
- Set secrets in the hosting provider's secret manager, not in frontend `VITE_*` variables.
- Configure Resend sender/domain and test verification/reset/notification emails.
- Configure Stripe Test Mode first; point its webhook to `https://YOUR_DOMAIN/api/billing/webhook`, then verify event delivery and signatures before live mode.
- Configure AI provider credentials and test generation/quotas.
- Configure TLS/HTTPS, domain, backups, monitoring, log retention, and rate limits at the hosting layer.
- Test upload limits, public portfolio links, account deletion, password recovery, and payment lifecycle in a real browser.

## Important limitations

- This is deployment preparation, not a public deployment. No hosting account, domain, MongoDB production URI, Resend key, AI key, or Stripe secret was supplied, and none was invented.
- `docker compose` and browser-level end-to-end tests must be run in an environment with Docker and configured secrets.
- Vite production build was not verified in the current offline workspace because the extracted `node_modules` does not contain a working Vite executable. The Docker build runs `npm ci` from the lockfile and then `npm run build` in the image; that build still needs to be executed on a Docker-enabled machine.
