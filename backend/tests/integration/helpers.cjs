const { clearCache } = require('../../src/integrations/ai-github/github/github.service.cjs');

/** Build a real fetch Response object with a JSON body. */
function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

/**
 * Replace global.fetch with a fake. `handler(url, options)` returns a Response
 * (or throws / returns a rejected promise). Returns { calls, restore }.
 * Supertest uses http directly, so only the module's outgoing calls are faked.
 */
function mockFetch(handler) {
  const original = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return handler(String(url), options);
  };
  return {
    calls,
    restore() {
      global.fetch = original;
    },
  };
}

/** A fetch fake that never answers until the request's abort signal fires. */
function hangingFetch(url, options) {
  return new Promise((resolve, reject) => {
    // A real network request keeps Node's event loop alive; this timer imitates that.
    const keepAlive = setInterval(() => {}, 1000);
    options.signal.addEventListener('abort', () => {
      clearInterval(keepAlive);
      reject(options.signal.reason);
    });
  });
}

const AI_ENV_NAMES = ['AI_BASE_URL', 'AI_API_KEY', 'AI_MODEL', 'AI_TIMEOUT_MS'];
const GITHUB_ENV_NAMES = ['GITHUB_TIMEOUT_MS', 'GITHUB_CACHE_TTL_MS'];

/** Set test env vars; returns a function that restores the previous values. */
function setEnv(values) {
  const names = [...AI_ENV_NAMES, ...GITHUB_ENV_NAMES];
  const previous = {};
  for (const name of names) {
    previous[name] = process.env[name];
    delete process.env[name];
  }
  Object.assign(process.env, values);
  clearCache();
  return () => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
    clearCache();
  };
}

const VALID_AI_ENV = {
  AI_BASE_URL: 'https://ai.example.test/v1/',
  AI_API_KEY: 'test-secret-key-123',
  AI_MODEL: 'test-model',
  AI_TIMEOUT_MS: '2000',
};

/** A minimal fake of GitHub's repository JSON (with extra fields we must drop). */
function rawRepo(overrides = {}) {
  return {
    id: 1,
    node_id: 'MDEwOlJlcG9zaXRvcnkx',
    name: 'CRUDS',
    full_name: 'TariqKhalaf/CRUDS',
    private: false,
    owner: { login: 'TariqKhalaf' },
    description: 'A CRUD application',
    html_url: 'https://github.com/TariqKhalaf/CRUDS',
    homepage: '',
    language: 'JavaScript',
    stargazers_count: 3,
    forks_count: 1,
    topics: ['crud', 'javascript'],
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-02-01T00:00:00Z',
    pushed_at: '2024-02-02T00:00:00Z',
    default_branch: 'main',
    fork: false,
    ...overrides,
  };
}

/** A fake successful chat-completions body. */
function chatCompletion(text) {
  return { choices: [{ index: 0, message: { role: 'assistant', content: text } }] };
}

module.exports = {
  jsonResponse,
  mockFetch,
  hangingFetch,
  setEnv,
  VALID_AI_ENV,
  rawRepo,
  chatCompletion,
};
