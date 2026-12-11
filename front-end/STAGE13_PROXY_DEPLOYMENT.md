# Stage 13 — Reverse Proxy Configuration

## Why this matters

The Docker deployment places Nginx in front of the Express API. Express rate-limit middleware needs the real visitor IP, not the shared Nginx container IP. At the same time, trusting arbitrary `X-Forwarded-For` headers would allow clients to spoof their IP and bypass IP-based limits.

## Current configuration

- `NODE_ENV=production` defaults Express to trust exactly one proxy hop.
- The bundled topology is browser → Nginx → Express, so one hop is expected.
- Development defaults to zero trusted proxy hops.
- `TRUST_PROXY_HOPS` can override the count, but only accepts integers from 0 through 10.
- Do not set Express proxy trust to `true` or `*`.

## If hosting topology changes

Set `TRUST_PROXY_HOPS` to the exact number of trusted reverse proxies between the client and Express. Ensure each trusted proxy overwrites/appends forwarding headers correctly and that the Express service cannot be reached directly from untrusted networks. Restart the backend after changing the variable.

## Verification

The Stage 13 test suite covers production/development defaults, explicit values, and malformed values. This is configuration-level verification; it does not replace a live deployment test through the actual hosting provider.
