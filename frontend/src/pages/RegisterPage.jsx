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
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-top" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <h1>{t('auth.registerTitle')}</h1>
        <p className="sub">{t('auth.registerSubtitle')}</p>
        {error && <div className="error-msg">{error}</div>}
        <div className="field">
          <label>{t('common.name')}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} placeholder={t('auth.namePlaceholder')} />
        </div>
        <div className="field">
          <label>{t('common.email')}</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('auth.emailPlaceholder')} />
        </div>
        <div className="field">
          <label>{t('common.password')}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder={t('auth.newPasswordPlaceholder')} />
          <div className="small muted" style={{ marginTop: 6 }}>{t('auth.newPasswordPlaceholder')}</div>
        </div>
        <button className="btn btn-primary" disabled={loading}>{loading ? t('auth.registering') : t('auth.registerButton')}</button>
        <div className="auth-links">
          <span className="muted">{t('auth.hasAccount')}</span>
          <Link to="/login">{t('auth.signIn')}</Link>
        </div>
      </form>
    </div>
  );
}
