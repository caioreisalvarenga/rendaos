import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import LanguageToggle from './LanguageToggle';
import ThemeToggle from './ThemeToggle';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const close = () => setMenuOpen(false);
  const displayName = user?.name || user?.email || '';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="btn btn-secondary hamburger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('nav.openMenu')}
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="brand">Renda<span>OS</span></div>
        </div>
        <div className="topbar-right">
          <LanguageToggle />
          <ThemeToggle />
          <span className="small hide-mobile">{t('nav.hello', { name: displayName })}</span>
          <button className="btn btn-secondary" onClick={logout}>{t('common.logout')}</button>
        </div>
      </header>

      <div className={`drawer-backdrop ${menuOpen ? 'open' : ''}`} onClick={close} />
      <aside className={`drawer ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="drawer-header">
          <div className="brand">Renda<span>OS</span></div>
          <button className="btn btn-secondary" onClick={close} aria-label={t('nav.closeMenu')}>✕</button>
        </div>
        <nav className="drawer-nav">
          <NavLink to="/products" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            {t('nav.products')}
          </NavLink>
          <NavLink to="/simulator" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            {t('nav.simulator')}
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
