# Stage 13 Changelog — Reverse Proxy and Client IP Handling

- Added explicit Express `trust proxy` configuration.
- Production defaults to exactly one trusted proxy, matching the bundled Nginx-to-API Docker topology; development defaults to no trusted proxies.
- Added `TRUST_PROXY_HOPS` for deployments with a different, known proxy topology and strict validation (0–10 integer hops).
- Passed the setting through Docker Compose and documented it in the deployment environment example.
- Added regression tests for defaults, overrides, and invalid values.
- Verified 29 root tests and 28 backend integration tests pass.

This prevents Express rate-limit middleware from treating every visitor behind Nginx as the same proxy IP, while avoiding the unsafe `trust proxy = true` setting. For a different hosting topology, set the hop count to the exact number of trusted proxies; do not use an unbounded setting.
