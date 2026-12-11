import { Link } from 'react-router-dom';

export default function PublicFooter() {
  return (
    <footer className="nf-footer">
      <div className="nf-container nf-footer-inner">
        <span>© {new Date().getFullYear()} NuraFolio. All rights reserved.</span>
        <nav aria-label="Footer">
          <a href="/#features">Features</a>
          <Link to="/templates">Templates</Link>
          <a href="/#pricing">Pricing</a>
          <Link to="/login">Login</Link>
        </nav>
      </div>
    </footer>
  );
}
