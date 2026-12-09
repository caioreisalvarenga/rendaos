import { useI18n } from '../hooks/useI18n';

export default function LanguageToggle() {
  const { language, toggleLanguage } = useI18n();
  const label = language === 'en' ? 'Switch to Portuguese' : 'Mudar para Inglês';
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm theme-toggle"
      onClick={toggleLanguage}
      aria-label={label}
      title={label}
    >
      {language === 'en' ? 'PT' : 'EN'}
    </button>
  );
}
