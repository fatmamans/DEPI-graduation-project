import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PublicNav from '../../components/marketing/PublicNav.jsx';
import DeviceFrame from '../../components/portfolio/DeviceFrame.jsx';
import UpgradeModal from '../../components/portfolio/UpgradeModal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { Alert, PageLoader, TemplateBadge } from '../../components/common/Bits.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useTemplates } from '../../hooks/useCatalog.js';
import { buildDocument } from '../../lib/portfolioSchema.js';
import { SAMPLE_INFO } from '../../lib/sampleInfo.js';
import { tplDesc, tplName } from './TemplatePickerPage.jsx';

export default function TemplatePreviewPage({ mode = 'app' }) {
  const { slug } = useParams();
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const planCtx = usePlan();
  const nav = useNavigate();
  const { data: templates, loading } = useTemplates();
  const [device, setDevice] = useState('desktop');
  const [upsell, setUpsell] = useState(false);
  const tpl = templates.find((x) => x.slug === slug);
  const doc = useMemo(() => (tpl?.config ? buildDocument({ info: SAMPLE_INFO, config: tpl.config, lang }) : null), [tpl, lang]);
  useEffect(() => { if (tpl) document.title = `${tplName(tpl, lang)} — NuraFolio`; }, [tpl, lang]);

  if (loading) return <PageLoader />;
  const back = mode === 'app' ? '/app/create/templates' : '/templates';
  if (!tpl || !doc) {
    return <div className="nf-center-screen"><div><h1 style={{ fontSize: 22 }}>Template not found</h1><Link className="nf-btn nf-mt-16" to={back}>Back to templates</Link></div></div>;
  }
  const allowed = !tpl.is_premium || planCtx?.plan?.premium_templates;
  const use = () => {
    if (!user) return nav('/signup', { state: { from: `/app/create/info?template=${tpl.slug}` } });
    if (!allowed) return setUpsell(true);
    return nav(`/app/create/info?template=${tpl.slug}`);
  };

  return (
    <>
      {mode === 'public' && <PublicNav />}
      <div className="nf-create-head">
        <div className="title">
          <Link to={back} className="nf-btn nf-btn--sm"><Icon name="arrowLeft" size={16} flip />{t('picker.title')}</Link>
          <div><h1>{tplName(tpl, lang)}</h1><small>{tplDesc(tpl, lang)}</small></div>
          <TemplateBadge premium={tpl.is_premium} label={{ free: t('common.free'), premium: t('common.premium') }} />
        </div>
        <div className="side">
          <div className="nf-devices" role="group" aria-label="Device">
            <button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>{t('common.desktop')}</button>
            <button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>{t('common.mobile')}</button>
          </div>
          <button type="button" className={`nf-btn ${allowed || !user ? 'nf-btn--primary' : 'nf-btn--soft'}`} onClick={use}>
            {user && !allowed && <Icon name="lock" size={14} />}{!user ? t('picker.signup_use') : allowed ? t('picker.use') : t('picker.unlock')}
          </button>
        </div>
      </div>
      <div style={{ padding: '12px 24px' }}><Alert type="info">This preview uses sample content. Your own information replaces it when you use the template.</Alert></div>
      <div className="nf-viewport" style={{ maxHeight: 'none' }}><DeviceFrame doc={doc} device={device} mode="preview" /></div>
      {upsell && <UpgradeModal onClose={() => setUpsell(false)} />}
    </>
  );
}
