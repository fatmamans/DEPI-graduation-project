import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from '../common/Logo.jsx';
import Icon from '../common/Icon.jsx';
import LanguageSwitch from '../common/LanguageSwitch.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const LINKS = [
  ['Features', '/#features'], ['How It Works', '/#how-it-works'], ['Templates', '/templates'], ['Pricing', '/#pricing'],
];

export default function PublicNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpen(false);
  // Same-page anchors scroll smoothly; other pages navigate to "/" first.
  const href = (h) => (pathname === '/' ? h.replace('/', '') : h);

  return (
    <header className="nf-nav">
      <div className="nf-container">
        <div className="nf-nav-inner">
          <Logo />
          <nav className="nf-nav-links" aria-label="Main">
            {LINKS.map(([label, to]) => (to.startsWith('/#')
              ? <a key={label} href={href(to)}>{label}</a>
              : <Link key={label} to={to}>{label}</Link>))}
          </nav>
          <div className="nf-nav-actions">
            <LanguageSwitch />
            {user ? (
              <Link to="/app" className="nf-btn nf-btn--primary">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="login">Login</Link>
                <Link to="/signup" className="nf-btn nf-btn--primary">Get Started</Link>
              </>
            )}
            <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon nf-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <Icon name={open ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
        <nav className={`nf-mobile-menu ${open ? 'is-open' : ''}`} aria-label="Mobile">
          {LINKS.map(([label, to]) => (to.startsWith('/#')
            ? <a key={label} href={href(to)} onClick={close}>{label}</a>
            : <Link key={label} to={to} onClick={close}>{label}</Link>))}
          {!user && <Link to="/login" onClick={close}>Login</Link>}
          <LanguageSwitch />
        </nav>
      </div>
    </header>
  );
}
