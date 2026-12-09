import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await forgotPassword({ email });
      setSuccess(t('auth.forgotSuccess'));
      setTimeout(() => navigate(`/reset-password?email=${encodeURIComponent(email)}`), 800);
    } catch (err) {
      setError(err.message || t('common.error'));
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
        </div>
        <form className="auth-card" onSubmit={onSubmit}>
          <div className="auth-top">
            <span className="auth-badge">{t('auth.secureAccess')}</span>
            <div className="auth-top-actions">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
          <h1>{t('auth.forgotTitle')}</h1>
          <p className="sub">{t('auth.forgotSubtitle')}</p>
          {error && <div className="error-msg" role="alert">{error}</div>}
          {success && <div className="success-msg">{success}</div>}
          <div className="field">
            <label htmlFor="forgot-email">{t('common.email')}</label>
            <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('auth.emailPlaceholder')} autoComplete="email" />
          </div>
          <button className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>{loading ? t('auth.sending') : t('auth.sendCode')}</button>
          <div className="auth-links">
            <Link to="/login">{t('auth.backToLogin')}</Link>
            <Link to="/reset-password">{t('auth.haveCode')}</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
