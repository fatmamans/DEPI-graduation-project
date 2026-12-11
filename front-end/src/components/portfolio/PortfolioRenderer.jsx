import { useMemo, useRef } from 'react';
import { cleanDocument, cleanUrl, fontStack, isSectionEmpty, SECTION_TITLES } from '../../lib/portfolioSchema.js';

// Renders a portfolio document. Pure presentation: every value is re-sanitised, nothing is
// ever injected as HTML, and the set of components is fixed. Safe for untrusted documents.

const HINTS = {
  en: {
    hero: 'Add your name and headline', about: 'Add a short introduction about yourself',
    skills: 'Add your skills', experience: 'Add your work experience', education: 'Add your education',
    projects: 'Add your projects', services: 'Add the services you offer', testimonials: 'Add real client quotes',
    contact: 'Add your email or links', hidden: 'Hidden', visit: 'View project',
  },
  ar: {
    hero: 'ضيف اسمك وعنوانك المهني', about: 'ضيف مقدمة قصيرة عنك', skills: 'ضيف مهاراتك',
    experience: 'ضيف خبراتك', education: 'ضيف تعليمك', projects: 'ضيف مشاريعك', services: 'ضيف الخدمات اللي بتقدمها',
    testimonials: 'ضيف آراء حقيقية من عملائك', contact: 'ضيف إيميلك أو روابطك', hidden: 'مخفي', visit: 'شوف المشروع',
  },
};

const href = (u) => {
  if (typeof u === 'string' && u.startsWith('#')) return `#pf-${u.slice(1)}`;
  return cleanUrl(u) || undefined;
};
const isExternal = (h) => !!h && /^https?:/i.test(h);

function SectionTitle({ children }) {
  return children ? <h2 className="pf-h2">{children}</h2> : null;
}

function Hero({ d, lang }) {
  const T = SECTION_TITLES[lang];
  const cta = href(d.ctaHref);
  return (
    <div className="pf-hero">
      {d.avatarUrl && <img className="pf-avatar" src={d.avatarUrl} alt="" referrerPolicy="no-referrer" loading="lazy" />}
      <div className="pf-hero-text">
        {d.location && <p className="pf-eyebrow">{d.location}</p>}
        <h1 className="pf-h1">{d.name}</h1>
        {d.headline && <p className="pf-headline">{d.headline}</p>}
        {d.tagline && <p className="pf-lead">{d.tagline}</p>}
        {cta && (
          <a className="pf-btn" href={cta} {...(isExternal(cta) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {d.ctaLabel || T.cta}
          </a>
        )}
      </div>
    </div>
  );
}

function About({ d }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <div className="pf-prose">{d.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
    </>
  );
}

function Skills({ d, variant }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      {variant === 'table' ? (
        <ul className="pf-skill-table">{d.items.map((s) => <li key={s}>{s}</li>)}</ul>
      ) : (
        <ul className="pf-chips">{d.items.map((s) => <li key={s} className="pf-chip">{s}</li>)}</ul>
      )}
    </>
  );
}

function Experience({ d, variant }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <ol className={`pf-entries ${variant === 'timeline' ? 'is-timeline' : ''}`}>
        {d.items.map((e) => (
          <li key={e.id} className="pf-entry">
            <div className="pf-entry-head">
              <h3 className="pf-h3">{[e.role, e.company].filter(Boolean).join(' · ')}</h3>
              {e.period && <span className="pf-meta">{e.period}</span>}
            </div>
            {e.description && <p className="pf-p">{e.description}</p>}
          </li>
        ))}
      </ol>
    </>
  );
}

function Education({ d }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <ol className="pf-entries">
        {d.items.map((e) => (
          <li key={e.id} className="pf-entry">
            <div className="pf-entry-head">
              <h3 className="pf-h3">{[e.title, e.institution].filter(Boolean).join(' · ')}</h3>
              {e.period && <span className="pf-meta">{e.period}</span>}
            </div>
            {e.description && <p className="pf-p">{e.description}</p>}
          </li>
        ))}
      </ol>
    </>
  );
}

function Projects({ d, variant, lang }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <div className={`pf-projects is-${variant}`}>
        {d.items.map((p) => {
          const link = cleanUrl(p.url, { allowMailto: false });
          return (
            <article key={p.id} className="pf-card pf-project">
              {p.imageUrl && <img className="pf-project-img" src={p.imageUrl} alt="" referrerPolicy="no-referrer" loading="lazy" />}
              <div className="pf-card-body">
                <h3 className="pf-h3">{p.name}</h3>
                {p.description && <p className="pf-p">{p.description}</p>}
                {p.tags.length > 0 && <ul className="pf-tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
                {link && <a className="pf-link" href={link} target="_blank" rel="noopener noreferrer">{HINTS[lang].visit} →</a>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Services({ d }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <div className="pf-grid">
        {d.items.map((s) => (
          <div key={s.id} className="pf-card pf-card-body">
            <h3 className="pf-h3">{s.title}</h3>
            {s.description && <p className="pf-p">{s.description}</p>}
          </div>
        ))}
      </div>
    </>
  );
}

function Testimonials({ d }) {
  return (
    <>
      <SectionTitle>{d.title}</SectionTitle>
      <div className="pf-grid">
        {d.items.map((q) => (
          <figure key={q.id} className="pf-card pf-card-body pf-quote">
            <blockquote>“{q.quote}”</blockquote>
            <figcaption><strong>{q.author}</strong>{q.role ? <span> · {q.role}</span> : null}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

function Contact({ d }) {
  return (
    <div className="pf-contact">
      <SectionTitle>{d.title}</SectionTitle>
      {d.body && <p className="pf-lead">{d.body}</p>}
      <div className="pf-contact-actions">
        {d.email && <a className="pf-btn" href={`mailto:${d.email}`}>{d.email}</a>}
        {d.links.map((l) => (
          <a key={l.id} className="pf-btn is-ghost" href={l.url} target="_blank" rel="noopener noreferrer">{l.label || l.url}</a>
        ))}
      </div>
    </div>
  );
}

const BODY = { hero: Hero, about: About, skills: Skills, experience: Experience, education: Education, projects: Projects, services: Services, testimonials: Testimonials, contact: Contact };

export default function PortfolioRenderer({ doc, mode = 'public', selectedId = null, onSelect = null }) {
  const clean = useMemo(() => cleanDocument(doc), [doc]);
  const frameRef = useRef(null);
  const { theme, sections, meta } = clean;
  const lang = meta.lang;
  const editing = mode === 'editor';

  const style = {
    '--pf-bg': theme.colors.bg, '--pf-surface': theme.colors.surface, '--pf-text': theme.colors.text,
    '--pf-muted': theme.colors.muted, '--pf-accent': theme.colors.accent,
    '--pf-font-heading': fontStack(theme.fonts.heading), '--pf-font-body': fontStack(theme.fonts.body),
  };

  const shown = sections.filter((s) => (editing ? true : s.visible && !isSectionEmpty(s)));
  const hero = sections.find((s) => s.type === 'hero');
  const navItems = shown.filter((s) => s.type !== 'hero' && s.visible && !isSectionEmpty(s));

  const scrollToSection = (e, id) => {
    e.preventDefault();
    const el = frameRef.current?.querySelector(`#pf-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onFrameClick = (e) => {
    const a = e.target.closest?.('a[href^="#pf-"]');
    if (a) scrollToSection(e, a.getAttribute('href').slice(4));
    else if (editing && e.target.closest?.('a')) e.preventDefault();
  };

  return (
    <div className="pf-frame" ref={frameRef} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} onClick={onFrameClick}>
      <div className={`pf pf-${theme.preset} pf-mode-${theme.mode} pf-r-${theme.radius}`} style={style}>
        <header className="pf-nav">
          <span className="pf-brand">{hero?.data.name || meta.title}</span>
          <nav aria-label="Sections">
            {navItems.map((s) => (
              <a key={s.id} href={`#pf-${s.id}`}>{s.data.title || SECTION_TITLES[lang][s.type]}</a>
            ))}
          </nav>
        </header>
        <main>
          {shown.map((s) => {
            const Body = BODY[s.type];
            const empty = isSectionEmpty(s);
            return (
              <section
                key={s.id}
                id={`pf-${s.id}`}
                className={`pf-sec pf-sec-${s.type} ${selectedId === s.id ? 'is-selected' : ''} ${!s.visible ? 'is-hidden' : ''} ${editing ? 'is-editable' : ''}`}
                onClick={editing && onSelect ? () => onSelect(s.id) : undefined}
              >
                <div className="pf-inner">
                  {editing && !s.visible && <span className="pf-badge">{HINTS[lang].hidden}</span>}
                  {empty && editing ? <p className="pf-empty">{HINTS[lang][s.type]}</p> : <Body d={s.data} variant={s.variant} lang={lang} />}
                </div>
              </section>
            );
          })}
        </main>
        <footer className="pf-footer">
          <div className="pf-inner">© {new Date().getFullYear()} {hero?.data.name || meta.title}</div>
        </footer>
      </div>
    </div>
  );
}
