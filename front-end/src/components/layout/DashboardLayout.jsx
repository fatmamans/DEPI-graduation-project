import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo, { LogoMark } from '../common/Logo.jsx';
import Icon from '../common/Icon.jsx';
import LanguageSwitch from '../common/LanguageSwitch.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { PlanProvider } from '../../context/PlanContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getProfileRow } from '../../services/profileService.js';

const NAV = [
  ['/app', 'nav.dashboard', 'home', true], ['/app/profile', 'nav.profile', 'idcard'], ['/app/drafts', 'nav.drafts', 'filePen'],
  ['/app/portfolios', 'nav.portfolios', 'layout'], ['/app/plan', 'nav.plan', 'award'], ['/app/settings', 'nav.settings', 'settings'],
];

function Shell() {
  const { user, signOut } = useAuth();
  const { t } = useI18n();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const { data: profile } = useAsync(() => getProfileRow(user.id), [user.id]);

  useEffect(() => setOpen(false), [pathname]);
  const name = profile?.full_name || user.email?.split('@')[0] || 'Account';

  return (
    <div className="nf-app">
      <a href="#main" className="nf-skip">Skip to content</a>
      <aside className={`nf-sidebar ${open ? 'is-open' : ''}`} aria-label="Dashboard navigation">
        <Logo to="/app" />
        <nav className="nf-side-nav">
          {NAV.map(([to, key, icon, end]) => (
            <NavLink key={to} to={to} end={!!end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
              <Icon name={icon} size={18} />{t(key)}
            </NavLink>
          ))}
        </nav>
        <div className="nf-user">
          <strong>{name}</strong><span>{profile?.email || user.email}</span>
          <button type="button" className="nf-linkbtn" onClick={async () => { await signOut(); nav('/'); }}>{t('nav.signout')}</button>
        </div>
      </aside>
      <div className="nf-main">
        <div className="nf-topbar">
          <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon name={open ? 'x' : 'menu'} /></button>
          <span className="nf-logo"><LogoMark size={26} />NuraFolio</span>
          <LanguageSwitch />
        </div>
        <main id="main" className="nf-main-inner"><Outlet /></main>
      </div>
      {open && <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 999, background: 'transparent', border: 0 }} />}
    </div>
  );
}

export default function DashboardLayout() {
  return <PlanProvider><Shell /></PlanProvider>;
}
