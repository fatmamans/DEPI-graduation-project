import { Link, useRouteError } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="nf-center-screen"><div>
      <h1 style={{ fontSize: 48 }}>404</h1>
      <p className="nf-muted nf-mt-8">We could not find that page.</p>
      <Link to="/" className="nf-btn nf-btn--primary nf-mt-16">Back to home</Link>
    </div></div>
  );
}

export function RouteError() {
  const err = useRouteError();
  console.error(err);
  return (
    <div className="nf-center-screen"><div style={{ maxWidth: 440 }}>
      <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
      <p className="nf-muted nf-mt-8">An unexpected error happened. Reloading usually fixes it.</p>
      <div className="nf-actions nf-mt-16" style={{ justifyContent: 'center' }}>
        <button className="nf-btn nf-btn--primary" onClick={() => window.location.reload()}>Reload</button>
        <Link to="/" className="nf-btn">Home</Link>
      </div>
    </div></div>
  );
}
