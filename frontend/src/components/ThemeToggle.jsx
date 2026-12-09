import { useI18n } from '../hooks/useI18n';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const { language } = useI18n();
  const isDark = theme === 'dark';
  const label = isDark
    ? (language === 'pt' ? 'Tema claro' : 'Light mode')
    : (language === 'pt' ? 'Tema escuro' : 'Dark mode');
  return (
    <button
      type="button"
      className={`btn btn-secondary theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      <span className="hide-mobile">{isDark ? (language === 'pt' ? 'Claro' : 'Light') : (language === 'pt' ? 'Escuro' : 'Dark')}</span>
    </button>
  );
}

