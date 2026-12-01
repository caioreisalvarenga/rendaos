import { useI18n } from '../hooks/useI18n';

export default function LanguageToggle() {
  const { language, toggleLanguage } = useI18n();
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm theme-toggle"
      onClick={toggleLanguage}
      aria-label={language === 'en' ? 'Switch to Portuguese' : 'Mudar para Inglês'}
      title={language === 'en' ? 'Switch to Portuguese' : 'Mudar para Inglês'}
    >
      {language === 'en' ? 'PT' : 'EN'}
    </button>
  );
}
