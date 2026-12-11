import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import CreateHeader from '../../components/layout/CreateHeader.jsx';
import ProfileEditor from '../../components/profile/ProfileEditor.jsx';
import CvUploader from '../../components/profile/CvUploader.jsx';
import UpgradeModal from '../../components/portfolio/UpgradeModal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { Alert, PageLoader } from '../../components/common/Bits.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useTemplates } from '../../hooks/useCatalog.js';
import { ApiError, friendlyError } from '../../lib/errors.js';
import { buildDocument, hasMeaningfulInfo, normalizeInfo } from '../../lib/portfolioSchema.js';
import { generateFromTemplate } from '../../services/aiService.js';
import { createPortfolio } from '../../services/portfolioService.js';
import { emptyInfo, loadProfile, saveProfileInfo } from '../../services/profileService.js';
import { tplName } from './TemplatePickerPage.jsx';

const BLOCK_MAP = { basics: ['basics', 'social'], summary: ['summary'], skills: ['skills'], experience: ['experience'], education: ['education'], projects: ['projects'], services: ['services'], testimonials: ['testimonials'] };

export function Steps({ current }) {
  const steps = ['Template', 'Your information', 'Generate', 'Edit & publish'];
  return (
    <ol className="nf-steps" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className={`s ${i < current ? 'is-done' : ''} ${i === current ? 'is-active' : ''}`} aria-current={i === current ? 'step' : undefined}>
          <span className="n">{i < current ? <Icon name="check" size={12} /> : i + 1}</span>{s}{i < steps.length - 1 && <span className="bar" />}
        </li>
      ))}
    </ol>
  );
}

export default function CreateInfoPage() {
  const [params] = useSearchParams();
  const slug = params.get('template');
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const { plan, refresh } = usePlan();
  const toast = useToast();
  const nav = useNavigate();
  const { data: templates, loading: tplLoading } = useTemplates();
  const tpl = templates.find((x) => x.slug === slug);

  const [state, setState] = useState({ loading: true, profile: null, info: emptyInfo(), source: 'profile' });
  const [saveToProfile, setSaveToProfile] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [upsell, setUpsell] = useState(null);
  const [cvNote, setCvNote] = useState(null);
  const inFlight = useRef(false);

  const reloadProfile = async () => {
    const { profile, info } = await loadProfile(user.id);
    setState((s) => ({ ...s, loading: false, profile, info: s.source === 'profile' || !hasMeaningfulInfo(s.info) ? { ...info, services: s.info.services, testimonials: s.info.testimonials } : s.info }));
    return { profile, info };
  };
  useEffect(() => { reloadProfile().then(({ info }) => { if (!hasMeaningfulInfo(info)) setSaveToProfile(true); }).catch((e) => { setError(friendlyError(e)); setState((s) => ({ ...s, loading: false })); }); }, [user.id]); // eslint-disable-line

  if (tplLoading || state.loading) return <PageLoader />;
  if (!tpl) return <div className="nf-center-screen"><div><h1 style={{ fontSize: 22 }}>Choose a template first</h1><Link className="nf-btn nf-btn--primary nf-mt-16" to="/app/create/templates">Browse templates</Link></div></div>;

  const fields = tpl.config?.info_fields || ['basics', 'summary', 'skills', 'experience', 'projects'];
  const blocks = fields.flatMap((f) => BLOCK_MAP[f] || []);
  const info = state.info;
  const ready = hasMeaningfulInfo(info) && info.full_name.trim().length > 1;
  const unlimited = plan?.limit === null;
  const outOfGenerations = plan && !unlimited && plan.remaining <= 0;
  const premiumLocked = tpl.is_premium && plan && !plan.premium_templates;

  const maybeSaveProfile = async () => { if (saveToProfile) await saveProfileInfo(normalizeInfo(info)); };

  const generate = async () => {
    if (inFlight.current || !ready) return;
    inFlight.current = true; setBusy('ai'); setError('');
    try {
      await maybeSaveProfile();
      const res = await generateFromTemplate({ templateId: tpl.id, info: normalizeInfo(info), lang });
      await refresh();
      if (!res.ai_text_used) toast.info('The AI wording was not used, so your own text was kept.');
      nav(`/app/portfolios/${res.portfolio_id}/edit?new=1`, { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'limit_reached') setUpsell('limit');
      else if (e instanceof ApiError && e.code === 'premium_required') setUpsell('premium');
      else setError(friendlyError(e));
      await refresh();
    } finally { inFlight.current = false; setBusy(''); }
  };

  // No AI, no generation used: build the template straight from the user's own information.
  const fillWithoutAi = async () => {
    if (inFlight.current || !ready) return;
    inFlight.current = true; setBusy('manual'); setError('');
    try {
      await maybeSaveProfile();
      const clean = normalizeInfo(info);
      const content = buildDocument({ info: clean, config: tpl.config, lang, title: `${clean.full_name} — ${tplName(tpl, 'en')}` });
      const id = await createPortfolio({ userId: user.id, title: content.meta.title || 'My portfolio', method: 'template', templateId: tpl.id, content });
      nav(`/app/portfolios/${id}/edit?new=1`, { replace: true });
    } catch (e) { setError(friendlyError(e)); } finally { inFlight.current = false; setBusy(''); }
  };

  const sources = [['profile', 'Use my saved profile', 'Start from the information you already saved.'], ['cv', 'Import from my CV', 'Upload a PDF; we extract it and you review it.'], ['manual', 'Fill in manually', 'Start empty and type your details.']];
  const pick = async (s) => {
    setState((x) => ({ ...x, source: s }));
    if (s === 'manual') setState((x) => ({ ...x, source: s, info: { ...emptyInfo(), services: [], testimonials: [] } }));
    if (s === 'profile') { const { info: i } = await loadProfile(user.id); setState((x) => ({ ...x, source: s, info: { ...i, services: x.info.services, testimonials: x.info.testimonials } })); }
  };

  return (
    <>
      <CreateHeader icon="grid" title={tplName(tpl, lang)} subtitle="Your information" back="/app/create/templates">
        {plan && <span className="nf-badge">{unlimited ? t('gen.unlimited') : t('gen.left', { left: plan.remaining, used: plan.used, limit: plan.limit })}</span>}
      </CreateHeader>
      <main className="nf-create-body" id="main" style={{ maxWidth: 960 }}>
        <Steps current={1} />
        {premiumLocked && <div className="nf-mt-16"><Alert type="warn">This is a Premium template and your plan does not include it. <Link className="nf-link" to="/app/plan">View Premium</Link></Alert></div>}
        <div className="nf-source-opts nf-mt-24" role="group" aria-label="Information source">
          {sources.map(([k, title, text]) => <button key={k} type="button" className="nf-source" aria-pressed={state.source === k} onClick={() => pick(k)}><strong>{title}</strong><span>{text}</span></button>)}
        </div>
        {state.source === 'cv' && (
          <div className="nf-mt-16" style={{ marginBottom: 24 }}>
            <CvUploader userId={user.id} profile={state.profile} onProfileChanged={reloadProfile}
              onParsed={(parsed, counts) => { setState((x) => ({ ...x, info: { ...normalizeInfo(parsed), services: x.info.services, testimonials: x.info.testimonials } })); setCvNote(counts); setSaveToProfile(true); }} />
            {cvNote && <div className="nf-mt-16"><Alert type="info">Imported {cvNote.experiences} roles, {cvNote.education} education items, {cvNote.skills} skills and {cvNote.projects} projects. <strong>Review everything below</strong> — the reader can make mistakes.</Alert></div>}
          </div>
        )}
        <ProfileEditor value={info} onChange={(i) => setState((x) => ({ ...x, info: i }))} userId={user.id} blocks={blocks} />

        <div className="nf-card nf-card--pad nf-mt-24" style={{ display: 'grid', gap: 16 }}>
          <label className="nf-cvcheck"><input type="checkbox" checked={saveToProfile} onChange={(e) => setSaveToProfile(e.target.checked)} />Also save this information to my profile for next time</label>
          {error && <Alert type="error">{error}</Alert>}
          {!ready && <p className="nf-hint">Add at least your name and some details (summary, skills, experience, education or projects).</p>}
          {outOfGenerations && <Alert type="warn">You have used all generations this month. You can still fill the template without AI, for free.</Alert>}
          <div className="nf-actions">
            <button type="button" className="nf-btn nf-btn--violet nf-btn--lg" disabled={!ready || !!busy || outOfGenerations || premiumLocked} onClick={generate}>
              {busy === 'ai' ? <><span className="nf-spin" />Writing your portfolio…</> : <><Icon name="sparkles" size={16} />Generate with AI</>}
            </button>
            <button type="button" className="nf-btn nf-btn--lg" disabled={!ready || !!busy || premiumLocked} onClick={fillWithoutAi}>
              {busy === 'manual' ? <span className="nf-spin" /> : null}Fill template without AI
            </button>
          </div>
          <p className="nf-hint">AI generation uses 1 of your monthly generations{plan && !unlimited ? ` (${plan.remaining} left)` : ''}. The AI only rewrites wording — your names, companies, dates and links are copied exactly. Editing afterwards is always free.</p>
        </div>
      </main>
      {upsell && <UpgradeModal reason={upsell === 'limit' ? 'limit' : 'premium'} onClose={() => setUpsell(null)} />}
    </>
  );
}
