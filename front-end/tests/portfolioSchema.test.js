import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanText, cleanUrl, cleanColor, cleanTheme, cleanDocument, normalizeInfo, buildDocument,
  numbersGrounded, sanitizeAiContent, sanitizeAiDesign, slugify, isValidSlug, themeWarnings,
  applySectionRegeneration, sanitizeSectionRegeneration, isSectionEmpty, SECTION_TYPES, FONT_OPTIONS,
} from '../src/lib/portfolioSchema.js';

const INFO = {
  full_name: 'Maya Lin', headline: 'Senior Product Designer', email: 'maya@studio.io', location: 'Seattle, WA',
  summary: 'Product designer with 6+ years crafting developer tools.',
  skills: ['Figma', 'Design Systems', 'figma'],
  social_links: { github: 'https://github.com/mayalin', linkedin: 'javascript:alert(1)' },
  experiences: [{ id: 'e1', role: 'Lead Product Designer', company: 'CloudForge', start_date: '2023', is_current: true,
    description: 'Led the design system used by 40k+ developers.' }],
  education: [{ id: 'd1', title: 'B.Des.', institution: 'University of Washington', start_date: '2016', end_date: '2020' }],
  projects: [
    { id: 'p1', name: 'Tokens CLI', description: 'Token generator.', url: 'github.com/mayalin/tokens', tags: ['CLI', 'Figma'] },
    { id: 'p2', name: 'Second', description: 'Another.' },
  ],
};

test('text cleaning strips tags and control chars', () => {
  assert.equal(cleanText('<img src=x onerror=alert(1)>Hi<script>x</script>'), 'Hix');
  assert.ok(!cleanText('<script>alert(1)</script>ok').includes('<'));
  assert.equal(cleanText('a\u0000b'), 'ab');
});

test('urls: only http(s)/mailto/anchors survive', () => {
  assert.equal(cleanUrl('javascript:alert(1)'), '');
  assert.equal(cleanUrl('data:text/html,<script>1</script>'), '');
  assert.equal(cleanUrl('JaVaScRiPt:alert(1)'), '');
  assert.equal(cleanUrl('https://github.com/x'), 'https://github.com/x');
  assert.equal(cleanUrl('github.com/x'), 'https://github.com/x');
  assert.equal(cleanUrl('mailto:a@b.co'), 'mailto:a@b.co');
  assert.equal(cleanUrl('mailto:a@b.co', { allowMailto: false }), '');
  assert.equal(cleanUrl('#contact'), '#contact');
  assert.equal(cleanUrl('//evil.com'), '');
});

test('colors validated', () => {
  assert.equal(cleanColor('#ABC', '#000000'), '#aabbcc');
  assert.equal(cleanColor('red; background:url(x)', '#111111'), '#111111');
  assert.equal(cleanColor('#12345', '#111111'), '#111111');
});

test('theme: fonts whitelisted, contrast enforced for AI themes', () => {
  const t = cleanTheme({ fonts: { heading: 'Comic Sans; }</style>', body: 'Poppins' } });
  assert.equal(t.fonts.heading, 'Inter');
  assert.equal(t.fonts.body, 'Poppins');
  const bad = cleanTheme({ mode: 'dark', colors: { bg: '#111111', text: '#222222', muted: '#1a1a1a', accent: '#151515', surface: '#111111' } }, { enforceContrast: true });
  assert.ok(themeWarnings(bad).length === 0);
  assert.ok(themeWarnings({ mode: 'dark', colors: { bg: '#111111', text: '#222222' } }).includes('text_contrast'));
});

test('document cleaning: unknown types dropped, duplicates dropped, section ids = type', () => {
  const d = cleanDocument({ sections: [{ type: 'hero', data: { name: '<b>X</b>' } }, { type: 'script' }, { type: 'hero' }, { type: 'about', data: { body: 'hi' } }] });
  assert.deepEqual(d.sections.map((s) => s.type), ['hero', 'about']);
  assert.equal(d.sections[0].data.name, 'X');
  assert.equal(d.sections[0].id, 'hero');
});

test('normalizeInfo dedupes skills and drops bad urls', () => {
  const i = normalizeInfo(INFO);
  assert.deepEqual(i.skills, ['Figma', 'Design Systems']);
  assert.equal(i.social_links.linkedin, undefined);
  assert.equal(i.social_links.github, 'https://github.com/mayalin');
  assert.equal(i.projects[0].url, 'https://github.com/mayalin/tokens');
});

test('buildDocument keeps user facts verbatim and never invents entries', () => {
  const doc = buildDocument({ info: INFO, config: { preset: 'minimal', theme: { mode: 'dark' }, sections: [{ type: 'hero' }, { type: 'experience' }, { type: 'education' }, { type: 'projects' }, { type: 'services' }, { type: 'testimonials' }, { type: 'contact' }] } });
  const by = Object.fromEntries(doc.sections.map((s) => [s.type, s]));
  assert.equal(by.hero.data.name, 'Maya Lin');
  assert.equal(by.experience.data.items.length, 1);
  assert.equal(by.experience.data.items[0].company, 'CloudForge');
  assert.equal(by.experience.data.items[0].period, '2023 — Present');
  assert.equal(by.education.data.items[0].period, '2016 — 2020');
  assert.equal(by.services.data.items.length, 0, 'no services invented');
  assert.equal(by.testimonials.data.items.length, 0, 'no testimonials invented');
  assert.ok(isSectionEmpty(by.services));
  assert.equal(by.contact.data.email, 'maya@studio.io');
  assert.equal(by.hero.data.ctaHref, 'mailto:maya@studio.io');
});

test('AI wording is merged, but facts stay user-owned', () => {
  const ai = sanitizeAiContent({
    headline: 'Designing tools developers love', tagline: 'Six years of craft.',
    experience: { e1: 'Led the design system used by 40k+ developers across products.', bogus: 'x' },
    projectOrder: ['p2', 'nope', 'p1'], skillsOrder: ['design systems', 'Rust'],
    company: 'EvilCorp',
  }, INFO);
  assert.equal(ai.experience.bogus, undefined);
  assert.deepEqual(ai.projectOrder, ['p2', 'p1']);
  assert.deepEqual(ai.skillsOrder, ['Design Systems']);
  const doc = buildDocument({ info: INFO, ai, config: { sections: [{ type: 'hero' }, { type: 'experience' }, { type: 'projects' }, { type: 'skills' }] } });
  const by = Object.fromEntries(doc.sections.map((s) => [s.type, s]));
  assert.equal(by.experience.data.items[0].company, 'CloudForge');
  assert.match(by.experience.data.items[0].description, /40k\+/);
  assert.equal(by.projects.data.items[0].id, 'p2');
  assert.deepEqual(by.skills.data.items, ['Design Systems', 'Figma']);
});

test('invented numbers are rejected (hallucination guard)', () => {
  assert.equal(numbersGrounded('Used by 40k+ developers', JSON.stringify(INFO)), true);
  assert.equal(numbersGrounded('Increased revenue by 300%', JSON.stringify(INFO)), false);
  assert.equal(numbersGrounded('بخبرة ٦ سنين', 'experience 6 years'), true);
  const ai = sanitizeAiContent({ tagline: 'Grew sales by 250% in one quarter.', about: 'Designer with 6+ years of experience.' }, INFO);
  assert.equal(ai.tagline, '', 'ungrounded number dropped');
  assert.match(ai.about, /6\+/);
  const doc = buildDocument({ info: INFO, ai, config: { sections: [{ type: 'hero' }] } });
  assert.ok(!doc.sections[0].data.tagline.includes('250'));
});

test('AI design: whitelist, hero forced first, contrast fixed', () => {
  const cfg = sanitizeAiDesign({
    theme: { mode: 'light', colors: { bg: '#ffffff', text: '#fafafa', accent: '#ffffff', muted: '#ffffff', surface: '#ffffff' }, fonts: { heading: 'Papyrus', body: 'Inter' } },
    sections: [{ type: 'projects', variant: 'masonry' }, { type: 'eval' }, 'about', 'about'],
  });
  assert.equal(cfg.sections[0].type, 'hero');
  assert.ok(cfg.sections.every((s) => SECTION_TYPES.includes(s.type)));
  assert.equal(cfg.sections.filter((s) => s.type === 'about').length, 1);
  assert.equal(cfg.sections.find((s) => s.type === 'projects').variant, undefined);
  assert.ok(FONT_OPTIONS.includes(cfg.theme.fonts.heading));
  assert.deepEqual(themeWarnings(cfg.theme), []);
});

test('section regeneration only touches wording', () => {
  const doc = buildDocument({ info: INFO, config: { sections: [{ type: 'hero' }, { type: 'experience' }] } });
  const exp = doc.sections.find((s) => s.type === 'experience');
  const res = sanitizeSectionRegeneration({ items: { e1: 'Owned the design system.', zzz: 'x' }, text: { headline: 'ignored for experience' } }, exp, INFO);
  const next = applySectionRegeneration(exp, res);
  assert.equal(next.data.items[0].description, 'Owned the design system.');
  assert.equal(next.data.items[0].company, 'CloudForge');
  assert.equal(next.data.items[0].period, exp.data.items[0].period);
});

test('slugs', () => {
  assert.equal(slugify('Maya Lin — Case Studies!'), 'maya-lin-case-studies');
  assert.equal(slugify('  --- '), '');
  assert.ok(isValidSlug('maya-lin'));
  assert.ok(!isValidSlug('a'));
  assert.ok(!isValidSlug('-bad'));
  assert.ok(!isValidSlug('bad--slug'));
  assert.ok(!isValidSlug('UPPER'));
});

test('arabic documents carry lang + arabic default titles', () => {
  const doc = buildDocument({ info: INFO, lang: 'ar', config: { sections: [{ type: 'hero' }, { type: 'skills' }] } });
  assert.equal(doc.meta.lang, 'ar');
  assert.equal(doc.sections[1].data.title, 'المهارات');
});
