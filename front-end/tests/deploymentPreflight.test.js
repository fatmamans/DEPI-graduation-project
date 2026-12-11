import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function runPreflight(contents) {
  const dir = mkdtempSync(join(tmpdir(), 'nurafolio-preflight-'));
  const envFile = join(dir, '.env');
  try {
    writeFileSync(envFile, contents);
    return spawnSync(process.execPath, ['scripts/deployment-preflight.mjs', envFile], { encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('deployment preflight rejects missing or short JWT secrets', () => {
  const result = runPreflight('JWT_SECRET=short\n');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /at least 32 characters/);
});

test('deployment preflight accepts a valid secret and warns for optional providers', () => {
  const result = runPreflight(`JWT_SECRET=${'x'.repeat(48)}\nCLIENT_URL=https://example.com\nCLIENT_APP_URL=https://example.com\nSITE_URL=https://example.com\n`);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /preflight passed/);
  assert.match(result.stderr, /disabled until provider credentials are configured/);
});

test('deployment preflight rejects malformed application URLs', () => {
  const result = runPreflight(`JWT_SECRET=${'x'.repeat(48)}\nSITE_URL=not-a-url\n`);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SITE_URL must be an absolute HTTP\(S\) URL/);
});


test('deployment preflight rejects long but known placeholder JWT secrets', () => {
  const result = runPreflight('JWT_SECRET=CHANGE_ME_generate_a_unique_random_secret_at_least_32_characters\n');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /placeholder value/);
});
