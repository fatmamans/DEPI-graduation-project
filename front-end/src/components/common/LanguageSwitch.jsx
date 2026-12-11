import { useI18n } from '../../context/I18nContext.jsx';

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <button type="button" className="nf-lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="Switch language">
      {t('lang.switch')}
    </button>
  );
}
