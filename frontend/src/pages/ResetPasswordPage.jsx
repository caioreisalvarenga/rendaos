import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ThemeToggle';

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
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
      setError('O código OTP deve ter 6 dígitos.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword({ email, otp, newPassword });
      setSuccess('Senha redefinida com sucesso. Você já pode entrar.');
      setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setError(err.message || 'Erro ao redefinir senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-top"><ThemeToggle /></div>
        <h1>Redefinir senha</h1>
        <p className="sub">Informe o código recebido por e-mail e sua nova senha.</p>
        {error && <div className="error-msg">{error}</div>}
        {success && <div className="success-msg">{success}</div>}
        <div className="field">
          <label>E-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Código OTP (6 dígitos)</label>
          <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" pattern="\d{6}" required />
        </div>
        <div className="field">
          <label>Nova senha</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
          <div className="small muted" style={{ marginTop: 6 }}>Mínimo 8 caracteres, 1 maiúscula e 1 número.</div>
        </div>
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Salvando...' : 'Redefinir senha'}</button>
        <div className="auth-links">
          <Link to="/login">Voltar ao login</Link>
        </div>
      </form>
    </div>
  );
}
