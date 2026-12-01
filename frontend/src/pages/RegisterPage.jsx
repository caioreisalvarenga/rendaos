import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ThemeToggle';

export default function RegisterPage() {
  const { register } = useAuth();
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
      setError(err.message || 'Falha no cadastro.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-top"><ThemeToggle /></div>
        <h1>Criar conta</h1>
        <p className="sub">Cadastre-se para comparar e simular investimentos.</p>
        {error && <div className="error-msg">{error}</div>}
        <div className="field">
          <label>Nome</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        </div>
        <div className="field">
          <label>E-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Senha</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          <div className="small muted" style={{ marginTop: 6 }}>Mínimo 8 caracteres, 1 maiúscula e 1 número.</div>
        </div>
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Criando...' : 'Criar conta'}</button>
        <div className="auth-links">
          <span className="muted">Já tem conta?</span>
          <Link to="/login">Entrar</Link>
        </div>
      </form>
    </div>
  );
}
