import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrustProxySetting } from '../backend prof/backend/nurab/src/config/trustProxy.js';

test('trusts one reverse proxy by default in production', () => {
  assert.equal(getTrustProxySetting({ NODE_ENV: 'production' }), 1);
});

test('does not trust proxies by default in development', () => {
  assert.equal(getTrustProxySetting({ NODE_ENV: 'development' }), 0);
});

test('accepts an explicit non-negative proxy hop count', () => {
  assert.equal(getTrustProxySetting({ NODE_ENV: 'production', TRUST_PROXY_HOPS: '2' }), 2);
  assert.equal(getTrustProxySetting({ NODE_ENV: 'production', TRUST_PROXY_HOPS: '0' }), 0);
});

test('rejects unsafe or malformed proxy hop settings', () => {
  for (const value of ['-1', '1.5', '11', 'all', 'true']) {
    assert.throws(() => getTrustProxySetting({ NODE_ENV: 'production', TRUST_PROXY_HOPS: value }));
  }
});
