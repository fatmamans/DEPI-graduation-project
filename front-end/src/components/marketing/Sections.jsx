import { Link } from 'react-router-dom';
import Icon from '../common/Icon.jsx';
import { TemplateBadge } from '../common/Bits.jsx';
import MiniPreview from '../portfolio/MiniPreview.jsx';
import { buildDocument } from '../../lib/portfolioSchema.js';
import { SAMPLE_INFO } from '../../lib/sampleInfo.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePlans, useTemplates } from '../../hooks/useCatalog.js';

export function Hero() {
  const { user } = useAuth();
  return (
    <section className="nf-hero">
      <div className="nf-container nf-hero-grid">
        <div>
          <span className="nf-eyebrow"><Icon name="sparkles" size={14} />AI-Powered Portfolio Studio</span>
          <h1>Your Portfolio,<br />Reimagined with AI.</h1>
          <p className="lead">Turn your experience, skills, and ideas into a professional portfolio. Choose a template or let AI create something completely unique.</p>
          <div className="nf-hero-cta">
            <Link to={user ? '/app/create' : '/signup'} className="nf-btn nf-btn--primary nf-btn--lg">Create Your Portfolio <Icon name="arrowRight" size={16} flip /></Link>
            <Link to="/templates" className="nf-btn nf-btn--lg">Explore Templates</Link>
          </div>
          <div className="nf-hero-points">
            <span><Icon name="checkCircle" size={16} />3 free generations / month</span>
            <span><Icon name="checkCircle" size={16} />Built for devs, designers &amp; students</span>
          </div>
        </div>
        <div className="nf-mock" aria-hidden="true">
          <div className="nf-mock-bar"><i /><i /><i /><span className="url">maya-lin.nurafolio.app</span><span className="nf-badge nf-badge--violet"><Icon name="sparkles" size={12} />AI Generated</span></div>
          <div className="nf-mock-grid">
            <div className="nf-mock-shot"><img src="/images/dev-portfolio-sample.jpg" alt="" /></div>
            <div className="nf-mock-shot" />
          </div>
          <div className="nf-mock-file"><Icon name="file" size={18} />CV_MayaLin_2026.pdf synced to 4 case studies<span className="nf-badge nf-badge--ok">Ready</span></div>
        </div>
      </div>
    </section>
  );
}

export function TwoWays() {
  const { user } = useAuth();
  return (
    <section className="nf-section" id="methods">
      <div className="nf-container">
        <h2>Two ways to build your standout site</h2>
        <p className="sub">Start from a curated layout populated with your CV, or describe your vision in plain English.</p>
        <div className="nf-grid-2 nf-mt-40">
          <article className="nf-card nf-way nf-way--a">
            <div className="nf-way-head"><span className="nf-badge nf-badge--premium">Option A · Structured</span><Icon name="grid" size={22} /></div>
            <h3>Build with Templates</h3>
            <p>Browse professionally crafted templates for engineers, designers, and students. Auto-fill every section from your uploaded CV.</p>
            <ul className="nf-checks">
              {['Select Free or Premium templates', 'Auto-populate from your CV & profile', 'Fine-tune colors, fonts, and sections'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}
            </ul>
            <div className="nf-way-foot"><Link to="/templates">Browse template gallery <Icon name="arrowRight" size={16} flip /></Link></div>
          </article>
          <article className="nf-card nf-way nf-way--b">
            <div className="nf-way-head"><span className="nf-badge nf-badge--violet" style={{ background: 'var(--nf-violet)', color: '#1b1038' }}>Option B · Prompt-Driven</span><Icon name="sparkles" size={22} className="" style={{ color: 'var(--nf-violet)' }} /></div>
            <h3>Generate From Scratch</h3>
            <p>Write a natural-language prompt describing your ideal layout, tone, and aesthetic. NuraFolio AI builds a bespoke portfolio in seconds.</p>
            <ul className="nf-checks">
              {['Describe structure and visual style naturally', 'Unique layout generated for your role', 'Edit every generated block visually'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}
            </ul>
            <div className="nf-way-foot"><Link to={user ? '/app/create/ai' : '/signup'}>Try AI prompt builder <Icon name="arrowRight" size={16} flip /></Link></div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    ['Add your CV or prompt', 'Upload your PDF resume once to populate your profile, or write a prompt describing the portfolio you want.'],
    ['Generate & customize', 'Refine copy, reorder case studies, toggle sections, and adjust typography and colors in the live visual editor.'],
    ['Publish with one click', 'Preview desktop and mobile views, then publish to your NuraFolio link and share with recruiters.'],
  ];
  return (
    <section className="nf-section nf-section--alt" id="how-it-works">
      <div className="nf-container">
        <h2>How It Works</h2>
        <p className="sub">Go from raw resume or prompt to a live, responsive portfolio in three clear steps.</p>
        <div className="nf-grid-3 nf-mt-40">
          {steps.map(([t, d], i) => (
            <article key={t} className="nf-card nf-step"><div className="nf-step-n">{i + 1}</div><h3>{t}</h3><p>{d}</p></article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FeaturedTemplates() {
  const { data } = useTemplates();
  const featured = data.slice(0, 3);
  return (
    <section className="nf-section" id="templates">
      <div className="nf-container">
        <div className="nf-section-head">
          <div><h2>Featured Templates</h2><p className="sub">Clean, responsive starting points tailored for technical and creative roles.</p></div>
          <Link to="/templates" className="nf-btn nf-btn--sm">View all templates</Link>
        </div>
        <div className="nf-grid-3 nf-mt-40">
          {featured.map((t) => (
            <Link key={t.id} to={`/templates/${t.slug}`} className="nf-card nf-tpl" aria-label={`Preview ${t.name}`}>
              <div style={{ aspectRatio: '16 / 10', position: 'relative', borderBottom: '1px solid var(--nf-border)' }}>
                {t.config
                  ? <MiniPreview doc={buildDocument({ info: SAMPLE_INFO, config: t.config })} height={800} />
                  : <div style={{ position: 'absolute', inset: 0, background: 'var(--nf-surface)' }} />}
              </div>
              <div className="nf-tpl-body">
                <div className="nf-tpl-top"><h3>{t.name}</h3><TemplateBadge premium={t.is_premium} /></div>
                <p>{t.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Features() {
  const items = [
    ['sparkles', 'AI Portfolio Generation', 'Generate bespoke layouts and tailored project summaries from a single prompt.', true],
    ['file', 'Smart CV Integration', 'Parse your resume into structured experience, skills, and project blocks automatically.'],
    ['grid', 'Professional Templates', 'Curated Free and Premium designs built for readability and recruiter scanning.'],
    ['sliders', 'Portfolio Customization', 'Adjust typography, color palettes, and section visibility in a live visual editor.'],
    ['rocket', 'Easy Publishing', 'Publish instantly to a clean public URL and update drafts without breaking live sites.'],
    ['devices', 'Responsive Portfolios', 'Every generated site adapts cleanly across desktop, tablet, and mobile screens.'],
  ];
  return (
    <section className="nf-section nf-section--alt" id="features">
      <div className="nf-container">
        <h2>Everything you need to ship faster</h2>
        <p className="sub">Designed to keep your portfolio current without wrestling with code or layout tools.</p>
        <div className="nf-grid-3 nf-mt-40">
          {items.map(([icon, t, d, v]) => (
            <article key={t} className="nf-card nf-feature"><Icon name={icon} size={20} className={v ? 'violet' : ''} /><h3>{t}</h3><p>{d}</p></article>
          ))}
        </div>
      </div>
    </section>
  );
}

function priceLabel(plan) {
  if (plan.price_cents === null || plan.price_cents === undefined) return 'Configured Plan';
  if (plan.price_cents === 0) return '$0';
  return `${new Intl.NumberFormat('en-US', { style: 'currency', currency: plan.currency || 'USD' }).format(plan.price_cents / 100)}/mo`;
}

export function Pricing() {
  const { user } = useAuth();
  const { data } = usePlans();
  const free = data.find((p) => p.code === 'free') || {};
  const premium = data.find((p) => p.code === 'premium') || {};
  const freeLimit = free.monthly_generation_limit ?? 3;
  return (
    <section className="nf-section" id="pricing">
      <div className="nf-container">
        <h2>Simple plans for every stage</h2>
        <p className="sub">Start free with {freeLimit} generations per month, or upgrade when you need Premium templates and expanded AI.</p>
        <div className="nf-plans nf-mt-40">
          <article className="nf-card nf-plan">
            <div className="nf-plan-head"><h3>Free Plan</h3><span className="nf-badge">Free</span></div>
            <div className="nf-plan-price">$0</div>
            <ul className="nf-checks nf-mt-24">
              {[`${freeLimit} portfolio generations per month`, 'Access to free templates', 'Basic customization', 'Limited AI features'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}
            </ul>
            <Link to={user ? '/app/create' : '/signup'} className="nf-btn nf-btn--block">Start for free</Link>
          </article>
          <article className="nf-card nf-plan nf-plan--premium">
            <div className="nf-plan-head"><h3>Premium Plan</h3><span className="nf-badge nf-badge--premium-solid"><Icon name="award" size={12} />Premium</span></div>
            <div className="nf-plan-price">{priceLabel(premium)}</div>
            <ul className="nf-checks nf-mt-24">
              {['Expanded or unlimited monthly generations', 'Full access to Premium templates', 'Advanced AI generation from scratch', 'Advanced visual customization'].map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}
            </ul>
            <Link to={user ? '/app/plan' : '/signup?plan=premium'} className="nf-btn nf-btn--primary nf-btn--block">Upgrade to Premium</Link>
          </article>
        </div>
      </div>
    </section>
  );
}

// PLACEHOLDER testimonials copied from the design. Replace with real customer quotes before launch.
const TESTIMONIALS = [
  ['"Uploaded my CV and had a clean engineering portfolio live before my afternoon interview."', 'Devon Brooks', 'Frontend Engineer'],
  ['"The AI prompt builder gave me a layout I never would have thought of, and editing sections took minutes."', 'Priya Nair', 'Product Designer'],
  ['"Finally a portfolio tool that doesn\'t overwhelm me with bloated dashboards or rigid themes."', 'Lucas Meyer', 'CS Graduate'],
];

export function Testimonials() {
  return (
    <section className="nf-section nf-section--alt">
      <div className="nf-container">
        <div className="nf-grid-3">
          {TESTIMONIALS.map(([q, n, r]) => <figure key={n} className="nf-card nf-quote"><p>{q}</p><strong>{n}<br /><span>{r}</span></strong></figure>)}
        </div>
        <div className="nf-faq" id="faq">
          <h2 style={{ fontSize: 24, marginTop: 48 }}>Frequently asked questions</h2>
          <div className="nf-mt-24">
            <details><summary>Does editing my CV overwrite my published portfolio?</summary><p>No. Your CV and profile act as a reusable source. Existing published sites stay untouched until you explicitly choose to update them.</p></details>
            <details><summary>Does editing an existing portfolio use a monthly generation?</summary><p>No. Editing text, swapping colors, or updating projects in the visual editor is always free and does not consume your monthly quota.</p></details>
            <details><summary>Will the AI make up experience or achievements?</summary><p>No. The AI only rewrites wording using the facts you provide. Names, companies, dates and links always come from your own data, and any number the AI adds that you did not provide is discarded.</p></details>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const { user } = useAuth();
  return (
    <div className="nf-container">
      <div className="nf-cta">
        <div><h2>Ready to launch your portfolio?</h2><p>Create your first site with a template or an AI prompt in minutes.</p></div>
        <Link to={user ? '/app/create' : '/signup'} className="nf-btn nf-btn--primary nf-btn--lg">Create Your Portfolio <Icon name="arrowRight" size={16} flip /></Link>
      </div>
    </div>
  );
}
