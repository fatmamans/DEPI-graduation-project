import test from 'node:test';
import assert from 'node:assert/strict';
import { createCorsOrigin, getAllowedOrigins } from '../backend prof/backend/nurab/src/config/corsOptions.js';

test('production CORS uses only explicitly configured origins', () => {
  const allowed = getAllowedOrigins({ NODE_ENV: 'production', CLIENT_URL: 'https://app.example.com, https://admin.example.com ' });
  assert.deepEqual([...allowed], ['https://app.example.com', 'https://admin.example.com']);
  assert.equal(allowed.has('http://localhost:5173'), false);
});

test('development CORS defaults to the Vite development origin', () => {
  const allowed = getAllowedOrigins({ NODE_ENV: 'development', CLIENT_URL: '' });
  assert.equal(allowed.has('http://localhost:5173'), true);
});

test('invalid, wildcard, and non-http origins are not added', () => {
  const allowed = getAllowedOrigins({ NODE_ENV: 'production', CLIENT_URL: '*,javascript:alert(1),not-a-url,https://good.example.com/path' });
  assert.deepEqual([...allowed], []);
});

test('CORS accepts allowlisted and origin-less requests only', async () => {
  const origin = createCorsOrigin(new Set(['https://app.example.com']));
  const invoke = (value) => new Promise((resolve, reject) => origin(value, (error, result) => error ? reject(error) : resolve(result)));
  assert.equal(await invoke('https://app.example.com'), true);
  assert.equal(await invoke(undefined), true);
  assert.equal(await invoke('https://attacker.example'), false);
});
