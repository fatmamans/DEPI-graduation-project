/**
 * GitHub service: the ONLY file that talks to the GitHub REST API.
 *
 * - Public data only (no token needed). Unauthenticated GitHub requests are
 *   limited to 60 per hour per IP, so we keep a small in-memory cache.
 * - Uses Node's native fetch (Node 18+).
 * - Converts GitHub's large response objects into small, clean objects.
 *
 * Optional environment variables:
 *   GITHUB_TIMEOUT_MS    request timeout in ms (default 10000)
 *   GITHUB_CACHE_TTL_MS  cache lifetime in ms; 0 disables the cache (default 60000)
 */
const { AppError } = require('../utils/errors.cjs');

const GITHUB_API_BASE_URL = 'https://api.github.com';
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_CACHE_TTL_MS = 60000;
const MAX_CACHE_ENTRIES = 200;

// url -> { expiresAt, value }
const cache = new Map();

function readPositiveNumber(envName, fallback, { allowZero = false } = {}) {
  const raw = process.env[envName];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || (n === 0 && !allowZero)) return fallback;
  return n;
}

function clearCache() {
  cache.clear();
}

/** Turn a raw GitHub repository object into the small shape we return. */
function normalizeRepository(raw) {
  return {
    id: raw.id,
    name: raw.name,
    fullName: raw.full_name,
    description: raw.description || null,
    htmlUrl: raw.html_url,
    homepage: raw.homepage || null,
    language: raw.language || null,
    stargazersCount: raw.stargazers_count ?? 0,
    forksCount: raw.forks_count ?? 0,
    topics: Array.isArray(raw.topics) ? raw.topics : [],
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    pushedAt: raw.pushed_at || null,
    defaultBranch: raw.default_branch,
    isFork: Boolean(raw.fork),
  };
}

function isTimeoutError(err) {
  return err && (err.name === 'TimeoutError' || err.name === 'AbortError');
}

/** Decide whether a failed response means "you hit the GitHub rate limit". */
function isRateLimited(response) {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  return response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after');
}

/** Convert a non-2xx GitHub response into an AppError. */
function mapGithubError(response, { notFoundCode, notFoundMessage }) {
  if (response.status === 404) {
    return new AppError(404, notFoundCode, notFoundMessage);
  }

  if (isRateLimited(response)) {
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    const details = Number.isFinite(reset) && reset > 0
      ? { resetAt: new Date(reset * 1000).toISOString() }
      : undefined;
    return new AppError(
      429,
      'GITHUB_RATE_LIMITED',
      'The GitHub API rate limit was exceeded. Please try again later.',
      details
    );
  }

  // Any other failure (403 for other reasons, 5xx, unexpected 4xx).
  return new AppError(502, 'GITHUB_API_ERROR', 'The GitHub API returned an unexpected error.');
}

/**
 * Perform a GET request against the GitHub API and return { body, link }.
 * Successful responses are cached briefly to avoid unnecessary requests.
 */
async function githubGet(path, errorOptions) {
  const url = `${GITHUB_API_BASE_URL}${path}`;
  const ttl = readPositiveNumber('GITHUB_CACHE_TTL_MS', DEFAULT_CACHE_TTL_MS, { allowZero: true });

  const cached = cache.get(url);
  if (ttl > 0 && cached && cached.expiresAt > Date.now()) return cached.value;

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        // GitHub rejects requests that have no User-Agent header.
        'User-Agent': 'PortfolioGenie',
      },
      signal: AbortSignal.timeout(readPositiveNumber('GITHUB_TIMEOUT_MS', DEFAULT_TIMEOUT_MS)),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AppError(504, 'GITHUB_TIMEOUT', 'The request to the GitHub API timed out.');
    }
    throw new AppError(503, 'GITHUB_UNAVAILABLE', 'Could not reach the GitHub API. Please try again later.');
  }

  if (!response.ok) throw mapGithubError(response, errorOptions);

  let body;
  try {
    body = await response.json();
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AppError(504, 'GITHUB_TIMEOUT', 'The request to the GitHub API timed out.');
    }
    throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'The GitHub API returned an invalid response.');
  }

  const value = { body, link: response.headers.get('link') || '' };

  if (ttl > 0) {
    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value); // drop oldest
    cache.set(url, { expiresAt: Date.now() + ttl, value });
  }
  return value;
}

/**
 * Get one page of a user's public repositories.
 * Inputs are expected to be validated already (see github.controller.js).
 *
 * @returns {Promise<{repositories: object[], pagination: object}>}
 */
async function getUserRepositories(username, { page = 1, perPage = 20, sort, direction } = {}) {
  const params = new URLSearchParams({ per_page: String(perPage), page: String(page) });
  if (sort) params.set('sort', sort);
  if (direction) params.set('direction', direction);

  const { body, link } = await githubGet(
    `/users/${encodeURIComponent(username)}/repos?${params.toString()}`,
    {
      notFoundCode: 'GITHUB_USER_NOT_FOUND',
      notFoundMessage: 'The requested GitHub user was not found.',
    }
  );

  if (!Array.isArray(body)) {
    throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'The GitHub API returned an invalid response.');
  }

  return {
    repositories: body.map(normalizeRepository),
    pagination: {
      page,
      perPage,
      hasNextPage: /rel="next"/.test(link), // GitHub tells us via the Link header
      hasPreviousPage: page > 1,
    },
  };
}

/** Get details of one public repository. */
async function getRepository(username, repo) {
  const { body } = await githubGet(
    `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`,
    {
      notFoundCode: 'GITHUB_REPO_NOT_FOUND',
      notFoundMessage: 'The requested GitHub repository was not found.',
    }
  );

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'The GitHub API returned an invalid response.');
  }
  return normalizeRepository(body);
}

module.exports = { getUserRepositories, getRepository, normalizeRepository, clearCache };
