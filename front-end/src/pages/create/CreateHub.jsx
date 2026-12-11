import { Link } from 'react-router-dom';
import CreateHeader from '../../components/layout/CreateHeader.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useI18n } from '../../context/I18nContext.jsx';

export default function CreateHub() {
  const { t } = useI18n();
  return (
    <>
      <CreateHeader icon="plus" title={t('hub.title')} subtitle={t('hub.subtitle')} />
      <main className="nf-create-body" id="main">
        <div className="nf-hub">
          <article className="nf-card nf-way nf-way--a">
            <div className="nf-way-head"><span className="nf-badge nf-badge--premium">A · Structured</span><Icon name="grid" size={22} /></div>
            <h3>{t('hub.a_title')}</h3><p>{t('hub.a_text')}</p>
            <div className="nf-way-foot"><Link to="/app/create/templates">{t('hub.a_cta')} <Icon name="arrowRight" size={16} flip /></Link></div>
          </article>
          <article className="nf-card nf-way nf-way--b">
            <div className="nf-way-head"><span className="nf-badge nf-badge--violet">B · Prompt-driven</span><Icon name="sparkles" size={22} style={{ color: 'var(--nf-violet)' }} /></div>
            <h3>{t('hub.b_title')}</h3><p>{t('hub.b_text')}</p>
            <div className="nf-way-foot"><Link to="/app/create/ai">{t('hub.b_cta')} <Icon name="arrowRight" size={16} flip /></Link></div>
          </article>
        </div>
      </main>
    </>
  );
}
