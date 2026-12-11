import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The Edge Functions use a generated copy of the schema. If someone edits the source and forgets
// `npm run sync:schema`, the browser and the server would validate differently.
test('server copy of portfolioSchema is in sync with the source', () => {
  const src = readFileSync('src/lib/portfolioSchema.js', 'utf8');
  const copy = readFileSync('supabase/functions/_shared/portfolioSchema.ts', 'utf8');
  assert.ok(copy.endsWith(src), 'run: npm run sync:schema');
});

test('seed templates only use whitelisted fonts, presets and section types', async () => {
  const { FONT_OPTIONS, PRESETS, SECTION_TYPES, VARIANTS } = await import('../src/lib/portfolioSchema.js');
  const sql = readFileSync('supabase/migrations/0003_seed.sql', 'utf8');
  const configs = [...sql.matchAll(/'(\{"preset"[\s\S]*?\})'::jsonb/g)].map((m) => JSON.parse(m[1]));
  assert.equal(configs.length, 6);
  for (const c of configs) {
    assert.ok(PRESETS.includes(c.preset));
    assert.ok(FONT_OPTIONS.includes(c.theme.fonts.heading) && FONT_OPTIONS.includes(c.theme.fonts.body));
    for (const s of c.sections) {
      assert.ok(SECTION_TYPES.includes(s.type));
      if (s.variant) assert.ok(VARIANTS[s.type].includes(s.variant));
    }
  }
});
