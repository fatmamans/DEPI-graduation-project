# Stage 12 — API Security Hardening

## Changes

- Replaced permissive CORS parsing with a normalized explicit origin allowlist.
- Production no longer silently falls back to localhost when `CLIENT_URL` is missing.
- Requests without an `Origin` header remain available for server-to-server calls.
- Added a stricter 12-request / 15-minute limiter to authentication endpoints.
- Added a separate 30-request / 15-minute limiter to AI endpoints to reduce abuse and unexpected provider costs.
- Added automated tests for CORS allowlist behavior.

## Configuration

Set `CLIENT_URL` to the exact frontend origin(s), comma-separated, for example:

`CLIENT_URL=https://your-frontend.example.com,https://www.your-domain.example`

Do not include URL paths. Use HTTPS in production.

## Verification scope

The tests validate CORS configuration logic and source-level security settings. They do not replace deployment testing behind the actual hosting proxy, nor do they verify live provider credentials.
