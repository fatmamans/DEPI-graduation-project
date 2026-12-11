# NuraFolio Setup

For the current, step-by-step setup instructions, start with **[START_HERE.md](START_HERE.md)**.

NuraFolio's active frontend runtime uses the Express + MongoDB backend. Authentication, profiles, file storage, portfolios, catalog, AI features, GitHub public repository import, and billing routes are implemented as backend APIs. The Supabase client dependency and active frontend Supabase runtime imports have been removed. The `supabase/` directory remains only as historical migration / Edge Function source; it is not used by the running React application or Express server.

## Current feature status

- **Backend-connected:** JWT registration/login/session, email verification and password recovery endpoints, profile read/update, avatar and image uploads, private CV upload/download, CV text parsing, portfolio CRUD/duplicate/publish/unpublish, public portfolio view, template and plan catalog, usage tracking, AI portfolio generation, AI writing assistant, public GitHub repository import, billing checkout/webhook/payment-history endpoints, and account deletion endpoint.
- **Requires provider configuration and live testing:** AI provider, email delivery, Stripe checkout/webhooks, production MongoDB, and public hosting. Implemented endpoints are not proof that external provider credentials or webhook settings are valid.
- **GitHub scope:** public repository lookup only; private repositories and GitHub OAuth are not included.
- **PDF scope:** text-based PDFs are supported by browser text extraction; scanned/image-only PDFs are not currently parsed.

## Security reminders

Never place MongoDB credentials, JWT secrets, AI keys, email provider keys, Stripe keys, or webhook secrets in `VITE_*` variables or frontend source. Keep real `.env` files out of Git. Use HTTPS in production and configure the exact trusted proxy hop count for the deployed topology.

## Automated checks

From the project root:

```bash
npm test
npm run test:backend
npm run build
```

Docker deployment instructions and environment variables are in `START_HERE.md` and `.env.deploy.example`.
