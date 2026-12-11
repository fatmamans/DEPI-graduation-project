# NuraFolio — Start Here

This is the current handoff guide for the integrated React/Vite + Express + MongoDB project.

## What is already connected

- Frontend authentication uses the Express API and JWT (`/api/auth`).
- Profile, avatar/image uploads, CV upload/download, and account settings use the backend.
- Portfolio create/edit/delete/duplicate/publish and public portfolio pages use MongoDB-backed API endpoints.
- Template/plan catalog, usage limits, billing history, and account deletion use backend endpoints.
- Portfolio AI generation and CV parsing use backend AI endpoints.
- Profile AI writing tools use the backend AI integration.
- GitHub import reads public repositories through the backend; it does not request private repository access.
- Supabase client dependency and frontend runtime imports have been removed. The `supabase/` directory is retained as historical source only and is not part of the application runtime.

## Before you start

Install **Node.js 18+**, npm, and have a MongoDB database available. For the easiest local setup, use MongoDB locally or MongoDB Atlas.

## Option A — Run locally (recommended for first test)

### 1. Configure the backend

Open a terminal in `backend prof/backend/nurab` and run:

```bash
npm install
```

Copy `.env.example` to `.env`, then set:

- `MONGODB_URI` — your MongoDB connection string.
- `JWT_SECRET` — a unique random secret with at least 32 characters.
- `CLIENT_URL=http://localhost:5173`
- `CLIENT_APP_URL=http://localhost:5173`
- `SITE_URL=http://localhost:5173`
- `PUBLIC_API_BASE_URL=http://localhost:5000/api`

Start the backend:

```bash
npm run dev
```

Keep this terminal open. The API should run at `http://localhost:5000`. Check `http://localhost:5000/api/health`; it should return HTTP 200 and `database: "connected"`.

### 2. Configure the frontend

Open a second terminal in the project root (the folder containing the root `package.json`) and run:

```bash
npm install
```

Create `.env.local` in the project root with:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_PUBLIC_PORTFOLIO_BASE_URL=http://localhost:5173/p
```

Start the frontend:

```bash
npm run dev
```

Open the local URL Vite prints (normally `http://localhost:5173`).

### 3. Check the project

From the project root:

```bash
npm test
npm run test:backend
npm run build
```

The first two commands run the automated root and backend tests. The build command verifies the production frontend bundle.

## Option B — Docker Compose

Use this when Docker Desktop / Docker Engine is installed and running.

1. In the project root, copy `.env.deploy.example` to `.env`.
2. Replace `JWT_SECRET` with a unique random secret of at least 32 characters. Do not leave the placeholder value.
3. For optional AI, email, and Stripe features, add the provider values described below. Keep all secrets only in `.env` / hosting secrets, never in `VITE_*` variables.
4. Run:

```bash
docker compose up --build -d
```

5. Open `http://localhost:8080` (or the port configured by `APP_PORT`).
6. Check `http://localhost:8080/api/health` for a healthy API/database response.

To stop the stack:

```bash
docker compose down
```

To stop it and delete the local MongoDB data volume (destructive):

```bash
docker compose down -v
```

## Optional provider setup

These features remain unavailable until the relevant provider credentials are configured and verified:

- **AI generation / AI writing / CV parsing:** set `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL` in the backend environment. Never expose the API key in the frontend.
- **Email verification / password recovery / notification emails:** set `EMAIL_API_KEY` and `EMAIL_FROM`; also configure the correct public `CLIENT_APP_URL` and `PUBLIC_API_BASE_URL`.
- **Premium billing:** set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_PREMIUM`, and `STRIPE_WEBHOOK_SECRET`; configure the Stripe webhook at `/api/billing/webhook` for the events listed in `backend prof/backend/nurab/.env.example`. Test in Stripe test mode first.
- **GitHub public repository import:** no OAuth secret is needed for public repositories. GitHub's unauthenticated API rate limit applies.

## What is not yet verified

The code-level tests do not prove that external accounts or production hosting are configured. Before public launch, the project owner must:

1. Add real MongoDB, AI, email, and Stripe credentials in the deployment environment as needed.
2. Test registration, verification email, login, password recovery, profile/image/CV uploads, portfolio publishing, AI generation, GitHub import, and billing end-to-end.
3. Deploy behind HTTPS, configure the correct frontend origins and `TRUST_PROXY_HOPS` for the actual proxy topology, and confirm health checks.
4. Configure database backups and monitoring.

The Docker CLI and a configured production environment were not available during this code review, so Docker runtime deployment and live provider flows have **not** been certified here.

## Test results from the latest code handoff

- Root automated tests: **29 passed**.
- Backend AI/GitHub integration tests: **28 passed**.
- Backend JavaScript syntax checks: passed.
- Docker Compose YAML parse and ZIP integrity checks: passed.
- Frontend production build: not run in this environment because frontend dependencies were not installed.

See `STAGE14_FINAL_HANDOFF.md` for the final audit summary and known boundaries.
