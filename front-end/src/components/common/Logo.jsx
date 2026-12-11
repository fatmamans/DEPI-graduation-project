import { Link } from 'react-router-dom';

export function LogoMark({ size = 32 }) {
  return (
    <span className="nf-logo-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="2" width="5.5" height="14" rx="1.2" /><rect x="10.5" y="2" width="5.5" height="5.5" rx="1.2" /><rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1.2" />
      </svg>
    </span>
  );
}

export default function Logo({ to = '/' }) {
  return <Link to={to} className="nf-logo" aria-label="NuraFolio home"><LogoMark />NuraFolio</Link>;
}
