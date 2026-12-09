import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const query = useQuery();
  const [email, setEmail] = useState(query.get('email') || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!/^\d{6}$/.test(otp)) {
      setError(t('auth.otpInvalid'));
      return;
    }
    setLoading(true);
    try {
      await resetPassword({ email, otp, newPassword });
      setSuccess(t('auth.resetSuccess'));
      setTimeout(() => navigate('/login'), 900);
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
          <h1>{t('auth.resetTitle')}</h1>
          <p className="sub">{t('auth.resetSubtitle')}</p>
          {error && <div className="error-msg" role="alert">{error}</div>}
          {success && <div className="success-msg">{success}</div>}
          <div className="field">
            <label htmlFor="reset-email">{t('common.email')}</label>
            <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('auth.emailPlaceholder')} autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="reset-otp">{t('auth.otpCodeHint')}</label>
            <input id="reset-otp" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" pattern="\d{6}" required placeholder="000000" />
          </div>
          <div className="field">
            <label htmlFor="reset-pass">{t('auth.newPassword')}</label>
            <input id="reset-pass" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} placeholder={t('auth.newPasswordPlaceholder')} autoComplete="new-password" />
            <div className="small muted" style={{ marginTop: 6 }}>{t('auth.passwordHint')}</div>
          </div>
          <button className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>{loading ? t('auth.resetting') : t('auth.resetButton')}</button>
          <div className="auth-links">
            <Link to="/login">{t('auth.backToLogin')}</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

