# Stage 10 Changelog

- Added `.github/workflows/ci.yml` for frontend tests/build, backend tests/syntax, deployment preflight, and Docker Compose configuration validation.
- Made `/api/health` report MongoDB readiness and return HTTP 503 if the database connection is unavailable.
- Added graceful API shutdown for SIGTERM/SIGINT.
- Added `STAGE10_CI_AND_RUNTIME_READINESS.md` with verification commands and explicit limitations.
