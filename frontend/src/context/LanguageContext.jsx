import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'rendaos-language';

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'en' || saved === 'pt') return saved;
  const browser = window.navigator?.language?.toLowerCase() || '';
  return browser.startsWith('pt') ? 'pt' : 'en';
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

function interpolate(template, params) {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => (params[key] !== undefined ? String(params[key]) : `{{${key}}}`));
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
    window.localStorage.setItem(STORAGE_KEY, language);
  }, [language]);

  const t = useCallback((key, params) => {
    const dict = translations[language] || translations.en;
    const fallback = translations.en;
    const value = getNestedValue(dict, key) ?? getNestedValue(fallback, key) ?? key;
    if (typeof value !== 'string') return key;
    return interpolate(value, params);
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'en' ? 'pt' : 'en'));
  }, []);

  const locale = language === 'pt' ? 'pt-BR' : 'en-US';

  const value = useMemo(() => ({ language, setLanguage, toggleLanguage, t, locale }), [language, t, toggleLanguage, locale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
