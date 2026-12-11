const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const service = require('../../src/integrations/ai-github/github/github.service.cjs');
const { jsonResponse, mockFetch, hangingFetch, setEnv, rawRepo } = require('./helpers.cjs');

describe('github.service', () => {
  let restoreEnv;
  let fetchMock;

  beforeEach(() => {
    restoreEnv = setEnv({ GITHUB_CACHE_TTL_MS: '0' });
  });
  afterEach(() => {
    if (fetchMock) fetchMock.restore();
    fetchMock = undefined;
    restoreEnv();
  });

  it('returns normalized repositories and pagination info', async () => {
    fetchMock = mockFetch(() =>
      jsonResponse([rawRepo(), rawRepo({ id: 2, name: 'B', full_name: 'TariqKhalaf/B', fork: true })], 200, {
        link: '<https://api.github.com/user/1/repos?page=2>; rel="next"',
      })
    );

    const result = await service.getUserRepositories('TariqKhalaf', { page: 1, perPage: 2, sort: 'updated' });

    assert.equal(result.repositories.length, 2);
    assert.deepEqual(Object.keys(result.repositories[0]).sort(), [
      'createdAt', 'defaultBranch', 'description', 'forksCount', 'fullName', 'homepage', 'htmlUrl',
      'id', 'isFork', 'language', 'name', 'pushedAt', 'stargazersCount', 'topics', 'updatedAt',
    ]);
    assert.equal(result.repositories[0].homepage, null); // empty string becomes null
    assert.equal(result.repositories[0].fullName, 'TariqKhalaf/CRUDS');
    assert.equal(result.repositories[1].isFork, true);
    assert.deepEqual(result.pagination, { page: 1, perPage: 2, hasNextPage: true, hasPreviousPage: false });

    const url = new URL(fetchMock.calls[0].url);
    assert.equal(url.pathname, '/users/TariqKhalaf/repos');
    assert.equal(url.searchParams.get('per_page'), '2');
    assert.equal(url.searchParams.get('sort'), 'updated');
    assert.equal(fetchMock.calls[0].options.headers['User-Agent'], 'PortfolioGenie');
  });

  it('throws GITHUB_USER_NOT_FOUND on 404', async () => {
    fetchMock = mockFetch(() => jsonResponse({ message: 'Not Found' }, 404));
    await assert.rejects(service.getUserRepositories('ghost'), { statusCode: 404, code: 'GITHUB_USER_NOT_FOUND' });
  });

  it('throws GITHUB_RATE_LIMITED on 403 with no remaining quota', async () => {
    fetchMock = mockFetch(() =>
      jsonResponse({ message: 'rate limit' }, 403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1900000000' })
    );
    await assert.rejects(service.getUserRepositories('someone'), (err) => {
      assert.equal(err.statusCode, 429);
      assert.equal(err.code, 'GITHUB_RATE_LIMITED');
      assert.ok(err.details.resetAt);
      return true;
    });
  });

  it('throws GITHUB_RATE_LIMITED on 429', async () => {
    fetchMock = mockFetch(() => jsonResponse({}, 429));
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 429 });
  });

  it('throws GITHUB_API_ERROR on 500', async () => {
    fetchMock = mockFetch(() => jsonResponse({}, 500));
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 502, code: 'GITHUB_API_ERROR' });
  });

  it('throws GITHUB_UNAVAILABLE on network failure', async () => {
    fetchMock = mockFetch(() => Promise.reject(new TypeError('fetch failed')));
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 503, code: 'GITHUB_UNAVAILABLE' });
  });

  it('throws GITHUB_TIMEOUT when the request takes too long', async () => {
    process.env.GITHUB_TIMEOUT_MS = '50';
    fetchMock = mockFetch(hangingFetch);
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 504, code: 'GITHUB_TIMEOUT' });
  });

  it('throws GITHUB_INVALID_RESPONSE for non-JSON or wrong-shaped bodies', async () => {
    fetchMock = mockFetch(() => new Response('<html>oops</html>', { status: 200 }));
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 502, code: 'GITHUB_INVALID_RESPONSE' });
    fetchMock.restore();
    fetchMock = mockFetch(() => jsonResponse({ not: 'an array' }));
    await assert.rejects(service.getUserRepositories('someone'), { statusCode: 502, code: 'GITHUB_INVALID_RESPONSE' });
  });

  it('returns normalized details for one repository', async () => {
    fetchMock = mockFetch(() => jsonResponse(rawRepo()));
    const repo = await service.getRepository('TariqKhalaf', 'CRUDS');
    assert.equal(repo.name, 'CRUDS');
    assert.equal(repo.owner, undefined); // unnecessary fields are dropped
    assert.equal(new URL(fetchMock.calls[0].url).pathname, '/repos/TariqKhalaf/CRUDS');
  });

  it('throws GITHUB_REPO_NOT_FOUND when the repository does not exist', async () => {
    fetchMock = mockFetch(() => jsonResponse({}, 404));
    await assert.rejects(service.getRepository('TariqKhalaf', 'nope'), { statusCode: 404, code: 'GITHUB_REPO_NOT_FOUND' });
  });

  it('caches successful responses to avoid repeated GitHub requests', async () => {
    process.env.GITHUB_CACHE_TTL_MS = '60000';
    fetchMock = mockFetch(() => jsonResponse([rawRepo()]));
    await service.getUserRepositories('TariqKhalaf');
    await service.getUserRepositories('TariqKhalaf');
    assert.equal(fetchMock.calls.length, 1);
  });

  it('does not cache failed responses', async () => {
    process.env.GITHUB_CACHE_TTL_MS = '60000';
    fetchMock = mockFetch(() => jsonResponse({}, 500));
    await assert.rejects(service.getUserRepositories('TariqKhalaf'));
    await assert.rejects(service.getUserRepositories('TariqKhalaf'));
    assert.equal(fetchMock.calls.length, 2);
  });
});
