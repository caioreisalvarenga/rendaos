import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from './ThemeToggle';

export default function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const close = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="btn btn-secondary hamburger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="brand">Renda<span>OS</span></div>
        </div>
        <div className="topbar-right">
          <ThemeToggle />
          <span className="small hide-mobile">Olá, {user?.name || user?.email}</span>
          <button className="btn btn-secondary" onClick={logout}>Sair</button>
        </div>
      </header>

      <div className={`drawer-backdrop ${menuOpen ? 'open' : ''}`} onClick={close} />
      <aside className={`drawer ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="drawer-header">
          <div className="brand">Renda<span>OS</span></div>
          <button className="btn btn-secondary" onClick={close} aria-label="Fechar menu">✕</button>
        </div>
        <nav className="drawer-nav">
          <NavLink to="/produtos" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            Produtos
          </NavLink>
          <NavLink to="/simulador" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            Simulador
          </NavLink>
        </nav>
        <div className="drawer-footer small muted">
          {user?.email}
        </div>
      </aside>

      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
