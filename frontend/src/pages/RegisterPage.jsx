import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import BrandLogo from '../components/BrandLogo';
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
        <div className="auth-brand">
          <BrandLogo size={52} />
        </div>

        <form className="auth-card" onSubmit={onSubmit}>
          <div className="auth-top">
            <span className="auth-badge">{t('auth.secureAccess')}</span>
            <div className="auth-top-actions">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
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
