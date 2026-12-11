import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CreateHeader from '../../components/layout/CreateHeader.jsx';
import PublicNav from '../../components/marketing/PublicNav.jsx';
import PublicFooter from '../../components/marketing/PublicFooter.jsx';
import MiniPreview from '../../components/portfolio/MiniPreview.jsx';
import UpgradeModal from '../../components/portfolio/UpgradeModal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ErrorState, Skeleton, TemplateBadge } from '../../components/common/Bits.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useTemplates } from '../../hooks/useCatalog.js';
import { useAsync } from '../../hooks/useAsync.js';
import { buildDocument } from '../../lib/portfolioSchema.js';
import { SAMPLE_INFO } from '../../lib/sampleInfo.js';
import { getProfileRow } from '../../services/profileService.js';

const CATS = ['developers', 'designers', 'freelancers', 'students'];
export const tplName = (t, lang) => (lang === 'ar' && t.name_ar ? t.name_ar : t.name);
export const tplDesc = (t, lang) => (lang === 'ar' && t.description_ar ? t.description_ar : t.description);

// mode "app": inside the create flow (needs login). mode "public": the open template gallery.
export default function TemplatePickerPage({ mode = 'app' }) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const planCtx = usePlan();
  const nav = useNavigate();
  const { data: templates, loading } = useTemplates();
  const [cat, setCat] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [q, setQ] = useState('');
  const [upsell, setUpsell] = useState(false);
  const profile = useAsync(() => (user && mode === 'app' ? getProfileRow(user.id) : Promise.resolve(null)), [user?.id, mode]);

  useEffect(() => { document.title = `${t('picker.title')} — NuraFolio`; }, [t]);

  const filtered = useMemo(() => templates.filter((x) => (cat === 'all' || x.category === cat)
    && (planFilter === 'all' || !x.is_premium)
    && (!q.trim() || `${x.name} ${x.name_ar} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()))), [templates, cat, planFilter, q]);

  const docs = useMemo(() => Object.fromEntries(templates.filter((x) => x.config).map((x) => [x.id, buildDocument({ info: SAMPLE_INFO, config: x.config, lang })])), [templates, lang]);
  const base = mode === 'app' ? '/app/create/templates' : '/templates';
  const allowed = (x) => !x.is_premium || planCtx?.plan?.premium_templates;

  const act = (x) => {
    if (!user) return nav('/signup', { state: { from: `/app/create/info?template=${x.slug}` } });
    if (!allowed(x)) return setUpsell(true);
    return nav(`/app/create/info?template=${x.slug}`);
  };
  const actionLabel = (x) => (!user ? t('picker.signup_use') : allowed(x) ? t('picker.use') : t('picker.unlock'));

  const body = (
    <div className={mode === 'app' ? 'nf-create-body' : 'nf-container'} style={mode === 'public' ? { paddingBlock: 40 } : undefined} id="main">
      {mode === 'public' && <div className="nf-page-head"><div><h1>{t('picker.title')}</h1><p>Free and Premium templates. Preview any of them, then sign up to use one.</p></div></div>}
      <div className="nf-filters">
        <div className="group" role="group" aria-label="Category">
          <button className="nf-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t('picker.all')} ({templates.length})</button>
          {CATS.map((c) => <button key={c} className="nf-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{t(`picker.${c}`)}</button>)}
        </div>
        <div className="group">
          <input className="nf-input nf-search" type="search" placeholder={t('picker.search')} aria-label={t('picker.search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="nf-select nf-search" style={{ width: 150 }} aria-label="Plan filter" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
            <option value="all">{t('picker.plans_all')}</option><option value="free">{t('picker.plans_free')}</option>
          </select>
        </div>
      </div>
      {loading ? <div className="nf-grid-3"><Skeleton h={420} /><Skeleton h={420} /><Skeleton h={420} /></div>
        : filtered.length === 0 ? <ErrorState error={{ message: t('picker.none') }} />
          : (
            <div className="nf-grid-3">
              {filtered.map((x) => (
                <article key={x.id} className="nf-card nf-tpl">
                  <Link to={`${base}/${x.slug}`} className="nf-tpl-thumb" aria-label={`${t('common.preview')} ${tplName(x, lang)}`}>
                    {docs[x.id] ? <MiniPreview doc={docs[x.id]} height={800} /> : null}
                  </Link>
                  <div className="nf-tpl-body">
                    <div className="nf-tpl-top"><h3>{tplName(x, lang)}</h3><TemplateBadge premium={x.is_premium} label={{ free: t('common.free'), premium: t('common.premium') }} /></div>
                    <p>{tplDesc(x, lang)}</p>
                    <span className="meta">{t('picker.sections', { n: x.section_count, who: t(`who.${x.category}`) })}</span>
                  </div>
                  <div className="nf-tpl-foot">
                    <Link to={`${base}/${x.slug}`} className="nf-btn nf-btn--sm">{t('common.preview')}</Link>
                    <button type="button" className={`nf-btn nf-btn--sm ${allowed(x) || !user ? 'nf-btn--primary' : 'nf-btn--soft'}`} onClick={() => act(x)}>
                      {user && !allowed(x) && <Icon name="lock" size={14} />}{actionLabel(x)}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
      {upsell && <UpgradeModal onClose={() => setUpsell(false)} />}
    </div>
  );

  if (mode === 'public') return <><PublicNav />{body}<PublicFooter /></>;
  return (
    <>
      <CreateHeader icon="grid" title={t('picker.title')} subtitle={t('picker.subtitle')} back="/app/create">
        <span className={`nf-badge ${profile.data?.cv_path ? 'nf-badge--ok' : 'nf-badge--warn'}`}><Icon name={profile.data?.cv_path ? 'checkCircle' : 'alert'} size={13} />{profile.data?.cv_path ? t('picker.cv_connected') : t('picker.no_cv')}</span>
        <Link to="/app/create/ai" className="nf-btn nf-btn--violet nf-btn--sm"><Icon name="sparkles" size={14} />{t('picker.or_ai')}</Link>
      </CreateHeader>
      {body}
    </>
  );
}
