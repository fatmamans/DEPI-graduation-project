import { Link } from 'react-router-dom';
import Icon from '../common/Icon.jsx';
import LanguageSwitch from '../common/LanguageSwitch.jsx';
import { useI18n } from '../../context/I18nContext.jsx';

export default function CreateHeader({ icon, violet, title, subtitle, back = '/app', children }) {
  const { t } = useI18n();
  return (
    <header className="nf-create-head">
      <div className="title">
        <Link to={back} className="nf-btn nf-btn--sm" aria-label={t('common.back_home')}><Icon name="arrowLeft" size={16} flip />{t('common.back_home')}</Link>
        <span className={`ico ${violet ? 'violet' : ''}`}><Icon name={icon} size={20} /></span>
        <div><h1>{title}</h1><small>{subtitle}</small></div>
      </div>
      <div className="side">{children}<LanguageSwitch /></div>
    </header>
  );
}
