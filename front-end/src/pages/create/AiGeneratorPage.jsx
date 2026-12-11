import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CreateHeader from '../../components/layout/CreateHeader.jsx';
import DeviceFrame from '../../components/portfolio/DeviceFrame.jsx';
import UpgradeModal from '../../components/portfolio/UpgradeModal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { Alert } from '../../components/common/Bits.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ApiError, friendlyError } from '../../lib/errors.js';
import { hasMeaningfulInfo, normalizeInfo } from '../../lib/portfolioSchema.js';
import { generateFromScratch } from '../../services/aiService.js';
import { deletePortfolio } from '../../services/portfolioService.js';
import { loadProfile } from '../../services/profileService.js';

const ROLES = ['designer', 'developer', 'freelancer', 'student'];
const STYLES = ['technical-dark', 'editorial-calm', 'creative-bold'];

export default function AiGeneratorPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const { plan, refresh } = usePlan();
  const toast = useToast();
  const nav = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [role, setRole] = useState('designer');
  const [style, setStyle] = useState('technical-dark');
  const [useCv, setUseCv] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // {id, doc}
  const [device, setDevice] = useState('desktop');
  const [upsell, setUpsell] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [profileEmpty, setProfileEmpty] = useState(false);
  const inFlight = useRef(false);

  const unlimited = plan?.limit === null;
  const exhausted = plan && !unlimited && plan.remaining <= 0;
  const tooShort = prompt.trim().length < 10;

  const generate = async () => {
    if (inFlight.current || tooShort || exhausted) return;
    inFlight.current = true; setBusy(true); setError(''); setConfirmRegen(false); setProfileEmpty(false);
    try {
      let info = {};
      if (useCv) {
        info = normalizeInfo((await loadProfile(user.id)).info);
        if (!hasMeaningfulInfo(info)) setProfileEmpty(true);
      }
      const res = await generateFromScratch({ prompt: prompt.trim(), role, style, info, lang });
      setResult({ id: res.portfolio_id, doc: res.content });
      await refresh();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'limit_reached') setUpsell(true);
      else setError(friendlyError(e));
      await refresh();
    } finally { inFlight.current = false; setBusy(false); }
  };

  const discard = async () => {
    try { await deletePortfolio(result.id); setResult(null); toast.info('Draft discarded.'); } catch (e) { toast.error(friendlyError(e)); }
  };

  const ideas = [['gen.idea1', 'gen.idea1_p', 'developer'], ['gen.idea2', 'gen.idea2_p', 'designer'], ['gen.idea3', 'gen.idea3_p', 'student']];

  return (
    <>
      <CreateHeader icon="sparkles" violet title={t('gen.title')} subtitle={t('gen.subtitle')} back="/app/create">
        {plan && <span className="nf-badge">{unlimited ? t('gen.unlimited') : t('gen.left', { left: plan.remaining, used: plan.used, limit: plan.limit })}</span>}
        <Link to="/app/create/templates" className="nf-btn nf-btn--sm">{t('gen.or_template')}</Link>
      </CreateHeader>
      <main className="nf-create-body" id="main">
        <div className="nf-gen">
          <section className="nf-card nf-gen-form" aria-label={t('gen.badge')}>
            <div className="nf-actions" style={{ justifyContent: 'space-between' }}>
              <span className="nf-badge nf-badge--violet"><Icon name="sparkles" size={12} />{t('gen.badge')}</span>
              <small className="nf-muted">{t('gen.new_draft')}</small>
            </div>
            <div className="nf-field">
              <label className="nf-label" htmlFor="prompt">{t('gen.describe')}</label>
              <textarea id="prompt" className="nf-textarea" rows={5} maxLength={4000} value={prompt} placeholder={t('gen.placeholder')} onChange={(e) => setPrompt(e.target.value)} />
              <div className="nf-actions"><span className="nf-hint">{t('gen.ideas')}</span>
                {ideas.map(([k, p, r]) => <button key={k} type="button" className="nf-chip nf-chip--tag" onClick={() => { setPrompt(t(p)); setRole(r); }}>{t(k)}</button>)}</div>
            </div>
            <div className="nf-field"><span className="nf-label" id="role-l">{t('gen.role')}</span>
              <div className="nf-seg" role="group" aria-labelledby="role-l">{ROLES.map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}>{t(`gen.role.${r}`)}</button>)}</div></div>
            <div className="nf-field"><span className="nf-label" id="style-l">{t('gen.style')}</span>
              <div className="nf-seg nf-seg--3" role="group" aria-labelledby="style-l">{STYLES.map((s) => <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)}>{t(`gen.style.${s}`)}</button>)}</div></div>
            <label className="nf-cvcheck"><input type="checkbox" checked={useCv} onChange={(e) => setUseCv(e.target.checked)} /><span style={{ flex: 1 }}>{t('gen.use_cv')}</span>{useCv && <Icon name="checkCircle" size={18} style={{ color: 'var(--nf-cyan)' }} />}</label>
            {profileEmpty && <Alert type="warn">{t('gen.no_profile')} <Link className="nf-link" to="/app/profile">{t('nav.profile')}</Link></Alert>}
            {error && <Alert type="error">{error}</Alert>}
            {exhausted && <Alert type="warn">{t('gen.limit_title')}. {t('gen.limit_text')} <Link to="/app/plan" className="nf-link">{t('common.premium')}</Link></Alert>}
            <div style={{ borderTop: '1px solid var(--nf-border)', paddingTop: 20 }}>
              <button type="button" className="nf-btn nf-btn--violet nf-btn--lg nf-btn--block" disabled={busy || tooShort || exhausted}
                onClick={() => (result ? setConfirmRegen(true) : generate())}>
                {busy ? <><span className="nf-spin" />{t('gen.generating')}</> : <><Icon name="sparkles" size={16} />{t('gen.generate')}</>}
              </button>
              <p className="nf-hint" style={{ textAlign: 'center', marginTop: 8 }}>{t('gen.cost')}</p>
            </div>
          </section>

          <section className="nf-card nf-preview-pane" aria-label="Preview" aria-live="polite">
            {result ? (
              <>
                <div className="nf-preview-bar">
                  <div className="nf-actions"><span className="nf-badge nf-badge--violet"><Icon name="sparkles" size={12} />{t('gen.draft_ai')}</span><span className="url">{result.doc.meta.title}</span></div>
                  <div className="nf-actions">
                    <div className="nf-devices" role="group" aria-label="Device">
                      <button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>{t('common.desktop')}</button>
                      <button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>{t('common.mobile')}</button>
                    </div>
                    <button type="button" className="nf-btn nf-btn--ghost nf-btn--sm" onClick={discard}>{t('common.delete')}</button>
                    <button type="button" className="nf-btn nf-btn--primary" onClick={() => nav(`/app/portfolios/${result.id}/edit?new=1`)}>{t('gen.save_edit')}</button>
                  </div>
                </div>
                <div className="nf-viewport"><DeviceFrame doc={result.doc} device={device} mode="preview" /></div>
              </>
            ) : (
              <div className="nf-gen-empty">
                {busy ? <div><span className="nf-spin" style={{ width: 28, height: 28 }} /><p className="nf-mt-16">{t('gen.generating')}</p></div>
                  : <div><Icon name="sparkles" size={34} style={{ color: 'var(--nf-violet)' }} /><h2 style={{ color: 'var(--nf-text)', fontSize: 18, marginTop: 14 }}>{t('gen.empty_title')}</h2><p className="nf-mt-8">{t('gen.empty_text')}</p></div>}
              </div>
            )}
          </section>
        </div>
      </main>
      {confirmRegen && <ConfirmDialog title="Generate a new version?" confirmLabel={t('gen.generate')} message={`This creates a new draft and uses another generation. Your current draft stays in My Drafts until you delete it.`} onCancel={() => setConfirmRegen(false)} onConfirm={generate} />}
      {upsell && <UpgradeModal reason="limit" onClose={() => setUpsell(false)} />}
    </>
  );
}
