import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ name, email, password });
      navigate('/');
    } catch (err) {
      setError(err.message || t('auth.registerTitle'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <div className="auth-hero">
          <div className="brand brand-mark"><span className="brand-dot" aria-hidden="true" />Renda<span>OS</span></div>
          <div className="eyebrow">{t('auth.heroEyebrow')}</div>
          <h2>{t('auth.heroTitle')}</h2>
          <p>{t('auth.heroSubtitle')}</p>
          <div className="auth-perks">
            <div className="auth-perk"><div className="auth-perk-icon">◈</div><div><strong>{t('auth.perk1Title')}</strong>{t('auth.perk1Text')}</div></div>
            <div className="auth-perk"><div className="auth-perk-icon">◎</div><div><strong>{t('auth.perk2Title')}</strong>{t('auth.perk2Text')}</div></div>
            <div className="auth-perk"><div className="auth-perk-icon">▣</div><div><strong>{t('auth.perk3Title')}</strong>{t('auth.perk3Text')}</div></div>
          </div>
        </div>

        <form className="auth-card" onSubmit={onSubmit}>
          <div className="auth-top">
            <span className="auth-badge">{t('auth.secureAccess')}</span>
            <div className="auth-top-actions">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
          <h1>{t('auth.registerTitle')}</h1>
          <p className="sub">{t('auth.registerSubtitle')}</p>
          {error && <div className="error-msg" role="alert">{error}</div>}
          <div className="field">
            <label htmlFor="reg-name">{t('common.name')}</label>
            <input id="reg-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} placeholder={t('auth.namePlaceholder')} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="reg-email">{t('common.email')}</label>
            <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('auth.emailPlaceholder')} autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="reg-pass">{t('common.password')}</label>
            <input id="reg-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder={t('auth.newPasswordPlaceholder')} autoComplete="new-password" />
            <div className="small muted" style={{ marginTop: 6 }}>{t('auth.passwordHint')}</div>
          </div>
          <button className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>{loading ? t('auth.registering') : t('auth.registerButton')}</button>
          <div className="auth-links">
            <span className="muted">{t('auth.hasAccount')}</span>
            <Link to="/login">{t('auth.signIn')}</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

