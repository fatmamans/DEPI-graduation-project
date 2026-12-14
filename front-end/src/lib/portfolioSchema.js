// Portfolio document schema, sanitizers and builder.
//
// This file is the single source of truth. It is copied to the Edge Functions
// (supabase/functions/_shared/portfolioSchema.ts) by `npm run sync:schema`.
// It must stay dependency-free and must run in both the browser and Deno.
//
// Safety model: portfolios are DATA, never code. Every string is cleaned here and
// again at render time; the renderer only ever maps data onto a fixed set of
// React components. AI output is never executed or injected as HTML.

export const SCHEMA_VERSION = 1;

export const SECTION_TYPES = [
  'hero', 'about', 'skills', 'experience', 'education',
  'projects', 'services', 'testimonials', 'contact',
];
export const FONT_OPTIONS = [
  'Inter', 'Playfair Display', 'Space Grotesk', 'DM Serif Display',
  'JetBrains Mono', 'Poppins', 'IBM Plex Sans Arabic',
];
export const RADIUS_OPTIONS = ['none', 'sm', 'md', 'lg'];
export const THEME_MODES = ['dark', 'light'];
export const PRESETS = ['minimal', 'modern', 'classic', 'colorful', 'futuristic', 'creative', 'editorial', 'freelance', 'engineer', 'studio', 'graduate', 'custom'];
export const TEMPLATE_PRESETS = ['minimal', 'modern', 'classic', 'colorful', 'futuristic', 'creative'];
export const TEMPLATE_PRESET_DETAILS = {
  minimal: { label: 'Minimal', mode: 'light', colors: { bg: '#ffffff', surface: '#f3f4f6', text: '#111827', muted: '#4b5563', accent: '#2563eb' }, heading: 'Inter', body: 'Inter', radius: 'md' },
  modern: { label: 'Modern', mode: 'dark', colors: { bg: '#0f172a', surface: '#1e293b', text: '#f8fafc', muted: '#cbd5e1', accent: '#60a5fa' }, heading: 'Space Grotesk', body: 'Inter', radius: 'lg' },
  classic: { label: 'Classic', mode: 'light', colors: { bg: '#faf8f5', surface: '#ffffff', text: '#292524', muted: '#57534e', accent: '#78350f' }, heading: 'Playfair Display', body: 'DM Serif Display', radius: 'sm' },
  colorful: { label: 'Colorful', mode: 'light', colors: { bg: '#fffbeb', surface: '#ffffff', text: '#1e1b4b', muted: '#312e81', accent: '#db2777' }, heading: 'Poppins', body: 'Poppins', radius: 'lg' },
  futuristic: { label: 'Futuristic', mode: 'dark', colors: { bg: '#050816', surface: 'rgba(15, 23, 42, 0.85)', text: '#e0f2fe', muted: '#cbd5e1', accent: '#22d3ee' }, heading: 'JetBrains Mono', body: 'JetBrains Mono', radius: 'sm' },
  creative: { label: 'Creative', mode: 'light', colors: { bg: '#f5f3ef', surface: '#ffffff', text: '#1c2526', muted: '#2a7b76', accent: '#e05a47' }, heading: 'Poppins', body: 'Inter', radius: 'none' },
};
export const VARIANTS = {
  projects: ['grid', 'list'],
  experience: ['timeline', 'list'],
  skills: ['chips', 'table'],
};
export const LANGS = ['en', 'ar'];
export const COLOR_KEYS = ['bg', 'surface', 'text', 'muted', 'accent'];
export const SOCIAL_KEYS = ['github', 'linkedin', 'website', 'twitter', 'behance', 'dribbble'];
export const LIMITS = { sections: 12, items: 30, tags: 10, links: 8, skills: 50 };

export const DEFAULT_COLORS = {
  dark: { bg: '#0b1120', surface: '#131c31', text: '#e2e8f0', muted: '#94a3b8', accent: '#22d3ee' },
  light: { bg: '#ffffff', surface: '#f4f6fb', text: '#0f172a', muted: '#5b6477', accent: '#4f46e5' },
};

export const SECTION_TITLES = {
  en: {
    about: 'About', skills: 'Skills', experience: 'Experience', education: 'Education',
    projects: 'Selected Projects', services: 'Services', testimonials: 'Testimonials',
    contact: 'Get in touch', cta: 'Contact me', contactBody: 'Have a project or an opportunity in mind? I would love to hear about it.',
  },
  ar: {
    about: 'عني', skills: 'المهارات', experience: 'الخبرة', education: 'التعليم',
    projects: 'أبرز المشاريع', services: 'الخدمات', testimonials: 'آراء العملاء',
    contact: 'تواصل معايا', cta: 'تواصل معايا', contactBody: 'عندك مشروع أو فرصة في بالك؟ يسعدني أسمع منك.',
  },
};

// ---------------------------------------------------------------------------
// Primitive cleaners
// ---------------------------------------------------------------------------
export function newId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function cleanText(v, max = 500) {
  let s = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  s = s
    .replace(/<[^>]*>/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n');
  return s.trim().slice(0, max);
}

export function cleanLine(v, max = 200) {
  return cleanText(v, max * 2).replace(/\s*\n+\s*/g, ' ').trim().slice(0, max);
}

export function cleanUrl(v, { allowMailto = true } = {}) {
  const s = cleanLine(v, 600);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
    } catch {
      return '';
    }
  }
  if (allowMailto && /^mailto:[^\s@]+@[^\s@]+$/i.test(s)) return s;
  if (/^#[A-Za-z0-9_-]{1,40}$/.test(s)) return s;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(s)) return cleanUrl('https://' + s, { allowMailto: false });
  return '';
}

export function cleanEmail(v) {
  const s = cleanLine(v, 254);
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s) ? s : '';
}

export function cleanColor(v, fallback) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
  }
  return fallback;
}

export function cleanId(v) {
  return typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : newId();
}

const list = (a) => (Array.isArray(a) ? a : []);

function uniqStrings(a, max, maxLen = 60) {
  const seen = new Set();
  const out = [];
  for (const raw of list(a)) {
    const s = cleanLine(raw, maxLen);
    const k = s.toLowerCase();
    if (s && !seen.has(k)) {
      seen.add(k);
      out.push(s);
      if (out.length >= max) break;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------
export function cleanTheme(t = {}, { enforceContrast = false } = {}) {
  const src = t && typeof t === 'object' ? t : {};
  const legacyPreset = {
    editorial: 'classic',
    freelance: 'creative',
    engineer: 'futuristic',
    studio: 'modern',
    graduate: 'colorful',
  };
  const rawPreset = PRESETS.includes(src.preset) ? src.preset : 'custom';
  const preset = legacyPreset[rawPreset] || rawPreset;
  const mode = THEME_MODES.includes(src.mode) ? src.mode : 'dark';
  const colors = {};
  const presetDetail = TEMPLATE_PRESET_DETAILS[preset];
  for (const k of COLOR_KEYS) {
    colors[k] = presetDetail
      ? cleanColor(presetDetail.colors[k], presetDetail.colors[k])
      : cleanColor(src.colors?.[k], DEFAULT_COLORS[mode][k]);
  }
  const font = (f) => (FONT_OPTIONS.includes(f) ? f : 'Inter');
  const theme = {
    preset,
    mode: presetDetail?.mode || mode,
    colors,
    fonts: {
      heading: font(presetDetail?.heading || src.fonts?.heading),
      body: font(presetDetail?.body || src.fonts?.body),
    },
    radius: presetDetail ? presetDetail.radius : (RADIUS_OPTIONS.includes(src.radius) ? src.radius : 'md'),
  };
  if (enforceContrast) {
    const d = DEFAULT_COLORS[mode];
    if (contrastRatio(colors.text, colors.bg) < 4.5) colors.text = d.text;
    if (contrastRatio(colors.muted, colors.bg) < 3) colors.muted = d.muted;
    if (contrastRatio(colors.accent, colors.bg) < 3) colors.accent = d.accent;
    if (contrastRatio(colors.text, colors.surface) < 4.5) colors.surface = d.surface;
  }
  return theme;
}

export function themeWarnings(theme) {
  const t = cleanTheme(theme);
  const w = [];
  if (contrastRatio(t.colors.text, t.colors.bg) < 4.5) w.push('text_contrast');
  if (contrastRatio(t.colors.muted, t.colors.bg) < 3) w.push('muted_contrast');
  if (contrastRatio(t.colors.accent, t.colors.bg) < 3) w.push('accent_contrast');
  return w;
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------
function cleanSectionData(type, d) {
  const title = (max = 80) => cleanLine(d.title, max);
  switch (type) {
    case 'hero':
      return {
        name: cleanLine(d.name, 120),
        headline: cleanLine(d.headline, 200),
        tagline: cleanText(d.tagline, 400),
        location: cleanLine(d.location, 120),
        avatarUrl: cleanUrl(d.avatarUrl, { allowMailto: false }),
        ctaLabel: cleanLine(d.ctaLabel, 60),
        ctaHref: cleanUrl(d.ctaHref),
      };
    case 'about':
      return { title: title(), body: cleanText(d.body, 3000) };
    case 'skills':
      return { title: title(), items: uniqStrings(d.items, LIMITS.skills) };
    case 'experience':
      return {
        title: title(),
        items: list(d.items).slice(0, LIMITS.items).map((e) => ({
          id: cleanId(e?.id),
          role: cleanLine(e?.role, 120),
          company: cleanLine(e?.company, 120),
          period: cleanLine(e?.period, 80),
          description: cleanText(e?.description, 2000),
        })),
      };
    case 'education':
      return {
        title: title(),
        items: list(d.items).slice(0, LIMITS.items).map((e) => ({
          id: cleanId(e?.id),
          title: cleanLine(e?.title, 160),
          institution: cleanLine(e?.institution, 160),
          period: cleanLine(e?.period, 80),
          description: cleanText(e?.description, 2000),
        })),
      };
    case 'projects':
      return {
        title: title(),
        items: list(d.items).slice(0, LIMITS.items).map((p) => ({
          id: cleanId(p?.id),
          name: cleanLine(p?.name, 160),
          description: cleanText(p?.description, 2000),
          url: cleanUrl(p?.url, { allowMailto: false }),
          imageUrl: cleanUrl(p?.imageUrl, { allowMailto: false }),
          tags: uniqStrings(p?.tags, LIMITS.tags, 30),
        })),
      };
    case 'services':
      return {
        title: title(),
        items: list(d.items).slice(0, LIMITS.items).map((s) => ({
          id: cleanId(s?.id),
          title: cleanLine(s?.title, 120),
          description: cleanText(s?.description, 1000),
        })),
      };
    case 'testimonials':
      return {
        title: title(),
        items: list(d.items).slice(0, LIMITS.items).map((q) => ({
          id: cleanId(q?.id),
          quote: cleanText(q?.quote, 800),
          author: cleanLine(q?.author, 120),
          role: cleanLine(q?.role, 120),
        })),
      };
    case 'contact':
      return {
        title: title(),
        body: cleanText(d.body, 600),
        email: cleanEmail(d.email),
        links: list(d.links).slice(0, LIMITS.links).map((l) => ({
          id: cleanId(l?.id),
          label: cleanLine(l?.label, 40),
          url: cleanUrl(l?.url, { allowMailto: false }),
        })).filter((l) => l.url),
      };
    default:
      return {};
  }
}

export function cleanSection(s) {
  if (!s || typeof s !== 'object' || !SECTION_TYPES.includes(s.type)) return null;
  const data = s.data && typeof s.data === 'object' ? s.data : {};
  const out = { id: s.type, type: s.type, visible: s.visible !== false, data: cleanSectionData(s.type, data) };
  if (VARIANTS[s.type]) {
    out.variant = VARIANTS[s.type].includes(s.variant) ? s.variant : VARIANTS[s.type][0];
  }
  return out;
}

export function defaultSection(type, lang = 'en') {
  const T = SECTION_TITLES[LANGS.includes(lang) ? lang : 'en'];
  const base = { id: type, type, visible: true };
  if (VARIANTS[type]) base.variant = VARIANTS[type][0];
  switch (type) {
    case 'hero': base.data = { name: '', headline: '', tagline: '', location: '', avatarUrl: '', ctaLabel: T.cta, ctaHref: '' }; break;
    case 'about': base.data = { title: T.about, body: '' }; break;
    case 'contact': base.data = { title: T.contact, body: T.contactBody, email: '', links: [] }; break;
    default: base.data = { title: T[type] || '', items: [] };
  }
  return base;
}

export function isSectionEmpty(section) {
  const d = section?.data || {};
  switch (section?.type) {
    case 'hero': return !d.name && !d.headline;
    case 'about': return !d.body;
    case 'contact': return !d.email && !(d.links && d.links.length);
    default: return !(d.items && d.items.length);
  }
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------
export function cleanDocument(doc) {
  const src = doc && typeof doc === 'object' ? doc : {};
  const lang = LANGS.includes(src.meta?.lang) ? src.meta.lang : 'en';
  const seen = new Set();
  const sections = [];
  for (const raw of list(src.sections)) {
    const s = cleanSection(raw);
    if (s && !seen.has(s.type)) {
      seen.add(s.type);
      sections.push(s);
      if (sections.length >= LIMITS.sections) break;
    }
  }
  return {
    version: SCHEMA_VERSION,
    meta: {
      title: cleanLine(src.meta?.title, 120),
      description: cleanLine(src.meta?.description, 300),
      lang,
    },
    theme: cleanTheme(src.theme),
    sections,
  };
}

export function emptyDocument({ lang = 'en', preset = 'custom' } = {}) {
  return cleanDocument({
    meta: { title: '', description: '', lang },
    theme: { preset, mode: 'dark' },
    sections: ['hero', 'about', 'projects', 'contact'].map((t) => defaultSection(t, lang)),
  });
}

// ---------------------------------------------------------------------------
// User information ("info") — the factual source for every generated portfolio
// ---------------------------------------------------------------------------
export function normalizeInfo(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const social = {};
  for (const k of SOCIAL_KEYS) {
    const u = cleanUrl(r.social_links?.[k], { allowMailto: false });
    if (u) social[k] = u;
  }
  return {
    full_name: cleanLine(r.full_name, 120),
    headline: cleanLine(r.headline, 160),
    email: cleanEmail(r.email),
    phone: cleanLine(r.phone, 40),
    location: cleanLine(r.location, 120),
    summary: cleanText(r.summary, 3000),
    avatar_url: cleanUrl(r.avatar_url, { allowMailto: false }),
    social_links: social,
    skills: uniqStrings(r.skills, LIMITS.skills),
    experiences: list(r.experiences).slice(0, LIMITS.items).map((e) => ({
      id: cleanId(e?.id),
      role: cleanLine(e?.role, 120),
      company: cleanLine(e?.company, 120),
      start_date: cleanLine(e?.start_date, 40),
      end_date: cleanLine(e?.end_date, 40),
      is_current: !!e?.is_current,
      description: cleanText(e?.description, 2000),
    })).filter((e) => e.role || e.company),
    education: list(r.education).slice(0, LIMITS.items).map((e) => ({
      id: cleanId(e?.id),
      title: cleanLine(e?.title, 160),
      institution: cleanLine(e?.institution, 160),
      start_date: cleanLine(e?.start_date, 40),
      end_date: cleanLine(e?.end_date, 40),
      description: cleanText(e?.description, 2000),
    })).filter((e) => e.title || e.institution),
    projects: list(r.projects).slice(0, LIMITS.items).map((p) => ({
      id: cleanId(p?.id),
      name: cleanLine(p?.name, 160),
      description: cleanText(p?.description, 2000),
      url: cleanUrl(p?.url, { allowMailto: false }),
      image_url: cleanUrl(p?.image_url, { allowMailto: false }),
      tags: uniqStrings(p?.tags, LIMITS.tags, 30),
    })).filter((p) => p.name),
    services: list(r.services).slice(0, LIMITS.items).map((s) => ({
      id: cleanId(s?.id),
      title: cleanLine(s?.title, 120),
      description: cleanText(s?.description, 1000),
    })).filter((s) => s.title),
    testimonials: list(r.testimonials).slice(0, LIMITS.items).map((q) => ({
      id: cleanId(q?.id),
      quote: cleanText(q?.quote, 800),
      author: cleanLine(q?.author, 120),
      role: cleanLine(q?.role, 120),
    })).filter((q) => q.quote && q.author),
  };
}

export function hasMeaningfulInfo(info) {
  const i = normalizeInfo(info);
  return !!(i.full_name || i.summary || i.skills.length || i.experiences.length || i.education.length || i.projects.length);
}

export function formatPeriod(start, end, current, lang = 'en') {
  const now = lang === 'ar' ? 'حتى الآن' : 'Present';
  const a = (start || '').trim();
  const b = current ? now : (end || '').trim();
  if (a && b) return `${a} — ${b}`;
  return a || b || '';
}

// ---------------------------------------------------------------------------
// Anti-hallucination guard for AI text
// ---------------------------------------------------------------------------
function asciiDigits(s) {
  return String(s)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

// Every number the AI writes ("40k+", "3 years", "2022") must already exist in what the
// user supplied. If it doesn't, the AI text is discarded and the user's own wording is kept.
export function numbersGrounded(text, corpus) {
  const tokens = asciiDigits(text).match(/\d+(?:[.,]\d+)*/g) || [];
  const hay = asciiDigits(corpus);
  return tokens.every((t) => hay.includes(t.replace(/[.,]+$/, '')));
}

export function sanitizeAiContent(raw, info, extraCorpus = '') {
  const src = raw && typeof raw === 'object' ? raw : {};
  const i = normalizeInfo(info);
  const corpus = JSON.stringify(i) + ' ' + extraCorpus;
  const line = (v, max) => { const s = cleanLine(v, max); return s && numbersGrounded(s, corpus) ? s : ''; };
  const text = (v, max) => { const s = cleanText(v, max); return s && numbersGrounded(s, corpus) ? s : ''; };
  const byId = (obj, ids, max) => {
    const out = {};
    if (obj && typeof obj === 'object') {
      for (const id of ids) {
        const s = text(obj[id], max);
        if (s) out[id] = s;
      }
    }
    return out;
  };
  const titles = {};
  if (src.sectionTitles && typeof src.sectionTitles === 'object') {
    for (const t of SECTION_TYPES) {
      const s = line(src.sectionTitles[t], 80);
      if (s) titles[t] = s;
    }
  }
  const skillSet = new Map(i.skills.map((s) => [s.toLowerCase(), s]));
  const projectIds = new Set(i.projects.map((p) => p.id));
  return {
    headline: line(src.headline, 200),
    tagline: text(src.tagline, 400),
    about: text(src.about, 3000),
    contactBody: text(src.contactBody, 600),
    sectionTitles: titles,
    experience: byId(src.experience, i.experiences.map((e) => e.id), 2000),
    education: byId(src.education, i.education.map((e) => e.id), 2000),
    projects: byId(src.projects, i.projects.map((p) => p.id), 2000),
    services: byId(src.services, i.services.map((s) => s.id), 1000),
    skillsOrder: list(src.skillsOrder).map((s) => skillSet.get(String(s).toLowerCase())).filter(Boolean),
    projectOrder: list(src.projectOrder).filter((id) => projectIds.has(id)),
  };
}

// ---------------------------------------------------------------------------
// AI "design" (from-scratch mode) → a safe template-like config
// ---------------------------------------------------------------------------
export function sanitizeAiDesign(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const theme = cleanTheme({ ...(src.theme || src), preset: 'custom' }, { enforceContrast: true });
  const seen = new Set();
  const sections = [];
  for (const s of list(src.sections)) {
    const type = typeof s === 'string' ? s : s?.type;
    if (SECTION_TYPES.includes(type) && !seen.has(type)) {
      seen.add(type);
      const entry = { type };
      if (VARIANTS[type] && VARIANTS[type].includes(s?.variant)) entry.variant = s.variant;
      sections.push(entry);
    }
  }
  if (!seen.has('hero')) sections.unshift({ type: 'hero' });
  if (sections.length < 3) {
    for (const t of ['about', 'projects', 'contact']) {
      if (!sections.some((x) => x.type === t)) sections.push({ type: t });
    }
  }
  return { preset: 'custom', theme, sections: sections.slice(0, 9) };
}

// ---------------------------------------------------------------------------
// Build a portfolio document from the user's facts (+ optional AI wording)
// ---------------------------------------------------------------------------
export function buildDocument({ info, config, ai = {}, lang = 'en', title = '' }) {
  const i = normalizeInfo(info);
  const L = LANGS.includes(lang) ? lang : 'en';
  const T = SECTION_TITLES[L];
  const cfg = config && typeof config === 'object' ? config : {};
  const theme = cleanTheme({ ...(cfg.theme || {}), preset: cfg.preset || cfg.theme?.preset });
  const titleFor = (type) => ai.sectionTitles?.[type] || T[type] || '';

  const orderedSkills = [
    ...list(ai.skillsOrder).filter((s) => i.skills.includes(s)),
    ...i.skills.filter((s) => !list(ai.skillsOrder).includes(s)),
  ];
  const projectRank = new Map(list(ai.projectOrder).map((id, n) => [id, n]));
  const orderedProjects = [...i.projects].sort(
    (a, b) => (projectRank.has(a.id) ? projectRank.get(a.id) : 999) - (projectRank.has(b.id) ? projectRank.get(b.id) : 999),
  );

  const links = Object.entries(i.social_links).map(([k, url]) => ({
    id: k, label: k.charAt(0).toUpperCase() + k.slice(1), url,
  }));

  const make = (spec) => {
    const type = spec.type;
    const s = defaultSection(type, L);
    if (spec.variant) s.variant = spec.variant;
    switch (type) {
      case 'hero':
        s.data = {
          name: i.full_name,
          headline: ai.headline || i.headline,
          tagline: ai.tagline || (i.summary.length > 240 ? i.summary.slice(0, 237).trimEnd() + '…' : i.summary),
          location: i.location,
          avatarUrl: i.avatar_url,
          ctaLabel: T.cta,
          ctaHref: i.email ? `mailto:${i.email}` : '#contact',
        };
        break;
      case 'about':
        s.data = { title: titleFor('about'), body: ai.about || i.summary };
        break;
      case 'skills':
        s.data = { title: titleFor('skills'), items: orderedSkills };
        break;
      case 'experience':
        s.data = {
          title: titleFor('experience'),
          items: i.experiences.map((e) => ({
            id: e.id, role: e.role, company: e.company,
            period: formatPeriod(e.start_date, e.end_date, e.is_current, L),
            description: ai.experience?.[e.id] || e.description,
          })),
        };
        break;
      case 'education':
        s.data = {
          title: titleFor('education'),
          items: i.education.map((e) => ({
            id: e.id, title: e.title, institution: e.institution,
            period: formatPeriod(e.start_date, e.end_date, false, L),
            description: ai.education?.[e.id] || e.description,
          })),
        };
        break;
      case 'projects':
        s.data = {
          title: titleFor('projects'),
          items: orderedProjects.map((p) => ({
            id: p.id, name: p.name, url: p.url, imageUrl: p.image_url, tags: p.tags,
            description: ai.projects?.[p.id] || p.description,
          })),
        };
        break;
      case 'services':
        s.data = {
          title: titleFor('services'),
          items: i.services.map((x) => ({ id: x.id, title: x.title, description: ai.services?.[x.id] || x.description })),
        };
        break;
      case 'testimonials':
        s.data = { title: titleFor('testimonials'), items: i.testimonials.map((q) => ({ ...q })) };
        break;
      case 'contact':
        s.data = { title: titleFor('contact'), body: ai.contactBody || T.contactBody, email: i.email, links };
        break;
      default:
        break;
    }
    return s;
  };

  const specs = list(cfg.sections).length ? list(cfg.sections) : [{ type: 'hero' }, { type: 'about' }, { type: 'projects' }, { type: 'contact' }];
  const sections = specs.filter((sp) => SECTION_TYPES.includes(sp?.type)).map(make);
  if (!sections.some((s) => s.type === 'hero')) sections.unshift(make({ type: 'hero' }));

  return cleanDocument({
    meta: {
      title: title || i.full_name,
      description: [i.full_name, i.headline].filter(Boolean).join(' — '),
      lang: L,
    },
    theme,
    sections,
  });
}

// ---------------------------------------------------------------------------
// Section regeneration (AI rewrites wording only)
// ---------------------------------------------------------------------------
export const REGENERABLE_TYPES = ['hero', 'about', 'experience', 'education', 'projects', 'services', 'contact'];

export function applySectionRegeneration(section, result) {
  const s = cleanSection(section);
  if (!s) return section;
  const text = result?.text || {};
  const items = result?.items || {};
  const d = { ...s.data };
  if (s.type === 'hero') {
    if (text.headline) d.headline = text.headline;
    if (text.tagline) d.tagline = text.tagline;
  } else if (s.type === 'about') {
    if (text.body) d.body = text.body;
  } else if (s.type === 'contact') {
    if (text.body) d.body = text.body;
  } else if (['experience', 'education', 'projects', 'services'].includes(s.type)) {
    d.items = d.items.map((it) => (items[it.id] ? { ...it, description: items[it.id] } : it));
  }
  return { ...s, data: d };
}

export function sanitizeSectionRegeneration(raw, section, info, extraCorpus = '') {
  const src = raw && typeof raw === 'object' ? raw : {};
  const corpus = JSON.stringify(normalizeInfo(info)) + ' ' + JSON.stringify(section?.data || {}) + ' ' + extraCorpus;
  const t = (v, max, multi) => {
    const s = multi ? cleanText(v, max) : cleanLine(v, max);
    return s && numbersGrounded(s, corpus) ? s : '';
  };
  const text = {
    headline: t(src.text?.headline, 200, false),
    tagline: t(src.text?.tagline, 400, true),
    body: t(src.text?.body, 3000, true),
  };
  const items = {};
  const ids = new Set(list(section?.data?.items).map((x) => x.id));
  if (src.items && typeof src.items === 'object') {
    for (const id of ids) {
      const s = t(src.items[id], 2000, true);
      if (s) items[id] = s;
    }
  }
  return { text, items };
}

// ---------------------------------------------------------------------------
// Misc helpers
// ---------------------------------------------------------------------------
export function slugify(input) {
  const s = String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 38)
    .replace(/-+$/g, '');
  return s;
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug) && !slug.includes('--');
}

export function fontStack(name) {
  const f = FONT_OPTIONS.includes(name) ? name : 'Inter';
  const serif = ['Playfair Display', 'DM Serif Display'].includes(f);
  const mono = f === 'JetBrains Mono';
  const tail = mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : serif ? 'Georgia, serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif';
  return `"${f}", "IBM Plex Sans Arabic", ${tail}`;
}
