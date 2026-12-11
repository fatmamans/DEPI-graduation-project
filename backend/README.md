# NuraFolio Backend — Integrated MVC structure

This folder is the single runnable Express + MongoDB backend.

## Structure

```text
nurab/
  package.json
  .env.example
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    utils/
    server.js
```

The MVC controllers and services have been integrated into the existing runnable backend. The existing MongoDB models, JWT utilities, middleware, database configuration, and server are reused rather than duplicated.

## Setup

1. Open a terminal in this `nurab` folder.
2. Run `npm install` (the package lock is included).
3. Copy `.env.example` to `.env`.
4. Set `MONGODB_URI`, `JWT_SECRET` (random, at least 32 characters), and `CLIENT_URL`.
5. Run `npm run dev`.
6. Check `http://localhost:5000/api/health`.

Do not share or commit `.env`.

## API endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` (Bearer token)
- `GET /api/profile`, `PUT /api/profile` (Bearer token)
- `GET/POST /api/portfolios`, `GET/PUT/DELETE /api/portfolios/:id` (Bearer token)
- `POST /api/portfolios/:id/publish`, `POST /api/portfolios/:id/unpublish` (Bearer token)
- `GET /api/public/portfolio/:slug`
- `GET /api/catalog/templates`, `GET /api/catalog/plans`
- `POST /api/ai/generate` (Bearer token; requires `AI_API_KEY` and `AI_MODEL`)

## Important: frontend integration is not complete

The React/Vite frontend currently uses Supabase directly. This backend does not automatically migrate the frontend. Adapt and test the frontend authentication and service modules to call these REST endpoints before removing Supabase. CV/file storage, password recovery/email verification, payments/subscriptions, GitHub OAuth, AI quotas, and existing Supabase RPC workflows still need implementation.
