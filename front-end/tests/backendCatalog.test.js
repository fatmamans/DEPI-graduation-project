import test from 'node:test';
import assert from 'node:assert/strict';
import { templates } from '../backend prof/backend/nurab/src/controllers/catalog.controller.js';

test('Backend catalog preserves all six seeded templates and their design configs', () => {
  assert.equal(templates.length, 6);
  for (const template of templates) {
    assert.ok(template.id);
    assert.ok(Array.isArray(template.config.sections));
    assert.ok(template.config.sections.some((section) => section.type === 'hero'));
    assert.ok(template.config.theme?.colors?.bg);
    assert.ok(Array.isArray(template.config.info_fields));
  }
});

test('Premium-only template flags match the seeded catalog', () => {
  const premium = templates.filter((template) => template.is_premium).map((template) => template.id);
  assert.deepEqual(premium.sort(), ['designer-editorial', 'product-studio']);
});
