# AI & GitHub integration (NuraFolio)

This project incorporates the supplied AI and GitHub integration package into the existing Express/Mongoose backend. It is not a second server.

## API routes

All routes below require the NuraFolio JWT (`Authorization: Bearer <token>`).

### AI writing tools
- `POST /api/ai/about-me` — generates a concise About Me section.
- `POST /api/ai/project-description` — generates a project description.

Both endpoints use `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, and `AI_TIMEOUT_MS` from the Backend `.env`. The API key must remain server-side. Responses use `{ success: true, data: { content, ... } }`. Missing or invalid provider configuration returns a clear error; the service does not fabricate text.

### Existing AI portfolio endpoints
- `POST /api/ai/generate` — template/scratch/section generation, with the existing monthly usage checks.
- `POST /api/ai/parse-cv` — CV text extraction, with the existing CV parsing usage checks.

These routes remain in the original NuraFolio AI service and were not replaced by the new writing tools.

### GitHub
- `GET /api/github/:username/repos?page=1&per_page=20&sort=updated&direction=desc`
- `GET /api/github/:username/repos/:repo`

Only public repository metadata is requested. The integration validates usernames, repository names and query values, normalizes the response, handles rate limits/timeouts, and caches successful responses briefly. It does not request private repository permissions or store a GitHub access token.

## Frontend integration

- `src/services/githubService.js` calls the authenticated GitHub endpoints.
- `src/services/aiService.js` exposes `generateAboutMe` and `generateProjectDescription` alongside existing portfolio-generation functions.
- The Profile page includes a GitHub public-repository importer and AI writing tools. Imported repositories and generated text are placed in the editable profile state; press **Save Changes** to persist them.

## Environment configuration

The Backend `.env.example` contains placeholders for:
- `AI_BASE_URL`
- `AI_API_KEY`
- `AI_MODEL`
- `AI_TIMEOUT_MS`
- `GITHUB_TIMEOUT_MS`
- `GITHUB_CACHE_TTL_MS`

No real API credentials are included. The GitHub public endpoints do not require a token. For production, confirm the model name and API compatibility with the AI provider selected by the project team.

## Tests

The supplied AI and GitHub service tests are included under `tests/integration/` and use mocked `fetch` responses, so they do not call real providers. Run from the Backend folder:

```bash
node --test tests/integration/*.test.cjs
```

The tests validate request construction, prompt-injection separation, validation/error mapping, timeouts, GitHub pagination normalization, rate-limit mapping and caching. Route-level tests from the supplied package require `supertest`; they are retained in the original integration source archive rather than included in the Backend test command.
