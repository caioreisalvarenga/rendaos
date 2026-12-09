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
          <div className="brand-mark">
            <span className="brand-dot" aria-hidden="true" />
            <div className="brand">Renda<span>OS</span></div>
          </div>
        </div>
        <div className="topbar-right">
          <LanguageToggle />
          <ThemeToggle />
          <span className="user-pill hide-mobile" title={displayName}>{t('nav.hello', { name: displayName })}</span>
          <button className="btn btn-secondary btn-sm" onClick={logout}>{t('common.logout')}</button>
        </div>
      </header>

      <div className={`drawer-backdrop ${menuOpen ? 'open' : ''}`} onClick={close} />
      <aside className={`drawer ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="drawer-header">
          <div className="brand-mark">
            <span className="brand-dot" aria-hidden="true" />
            <div className="brand">Renda<span>OS</span></div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={close} aria-label={t('nav.closeMenu')}>✕</button>
        </div>
        <div className="drawer-section-label">{t('nav.menu')}</div>
        <nav className="drawer-nav">
          <NavLink to="/products" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            <span aria-hidden="true">◈</span> {t('nav.products')}
          </NavLink>
          <NavLink to="/simulator" className={({ isActive }) => `drawer-link ${isActive ? 'active' : ''}`} onClick={close}>
            <span aria-hidden="true">◎</span> {t('nav.simulator')}
          </NavLink>
        </nav>
        <div className="drawer-footer small muted">
          <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>{displayName}</div>
          <div>{user?.email}</div>
        </div>
      </aside>

      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
