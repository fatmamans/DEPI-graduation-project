import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PortfolioRenderer from '../../components/portfolio/PortfolioRenderer.jsx';
import { PageLoader } from '../../components/common/Bits.jsx';
import { cleanDocument } from '../../lib/portfolioSchema.js';
import { getPublished } from '../../services/portfolioService.js';

function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

// Public, no login. Reads ONLY through get_published_portfolio(), which returns the published
// snapshot — never drafts — and hides portfolios whose owner no longer has access.
export default function PublicPortfolioPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let alive = true;
    getPublished(slug).then((res) => {
      if (!alive) return;
      if (!res?.content) { setState({ missing: true }); return; }
      const doc = cleanDocument(res.content);
      const hero = doc.sections.find((s) => s.type === 'hero');
      document.title = doc.meta.title || res.title || 'Portfolio';
      setMeta('description', doc.meta.description || hero?.data.tagline?.slice(0, 160) || '');
      setState({ doc });
    }).catch(() => alive && setState({ error: true }));
    return () => { alive = false; };
  }, [slug]);

  if (state.loading) return <PageLoader />;
  if (state.missing || state.error) {
    return (
      <div className="nf-center-screen"><div>
        <h1 style={{ fontSize: 24 }}>{state.error ? 'Something went wrong' : 'This portfolio is not available'}</h1>
        <p className="nf-muted nf-mt-8">{state.error ? 'Please try again in a moment.' : 'It may be unpublished, or the address may be wrong.'}</p>
        <Link to="/" className="nf-btn nf-btn--primary nf-mt-16">Go to NuraFolio</Link>
      </div></div>
    );
  }
  return (
    <>
      <PortfolioRenderer doc={state.doc} mode="public" />
      <a href="/" style={{ position: 'fixed', insetInlineEnd: 12, insetBlockEnd: 12, background: 'rgba(11,17,32,.88)', color: '#cbd5e1', fontSize: 12, padding: '6px 10px', borderRadius: 99, textDecoration: 'none', border: '1px solid #1e2a42' }}>Made with NuraFolio</a>
    </>
  );
}
