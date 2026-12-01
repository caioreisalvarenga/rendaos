import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email, password });
      navigate('/');
    } catch (err) {
      setError(err.message || t('auth.loginTitle'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-top" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <h1>{t('auth.loginTitle')}</h1>
        <p className="sub">{t('auth.loginSubtitle')}</p>
        {error && <div className="error-msg">{error}</div>}
        <div className="field">
          <label>{t('common.email')}</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('auth.emailPlaceholder')} />
        </div>
        <div className="field">
          <label>{t('common.password')}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder={t('auth.passwordPlaceholder')} />
        </div>
        <button className="btn btn-primary" disabled={loading}>{loading ? t('auth.loggingIn') : t('auth.loginButton')}</button>
        <div className="auth-links">
          <Link to="/forgot-password">{t('auth.forgotPassword')}</Link>
          <Link to="/register">{t('auth.createAccount')}</Link>
        </div>
      </form>
    </div>
  );
}
