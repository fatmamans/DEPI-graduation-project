import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DeviceFrame from '../../components/portfolio/DeviceFrame.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ErrorState, PageLoader } from '../../components/common/Bits.jsx';
import { friendlyError } from '../../lib/errors.js';
import { getPortfolio } from '../../services/portfolioService.js';

// Shows the SAVED working copy exactly as visitors will see it once published.
export default function PreviewPage() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true });
  const [device, setDevice] = useState('desktop');
  useEffect(() => { getPortfolio(id).then((p) => setState({ p })).catch((e) => setState({ error: e })); }, [id]);
  if (state.loading) return <PageLoader />;
  if (state.error || !state.p) return <div className="nf-center-screen"><div style={{ maxWidth: 420 }}><ErrorState error={{ message: state.error ? friendlyError(state.error) : 'Portfolio not found.' }} /><Link className="nf-btn nf-mt-16" to="/app">Back to dashboard</Link></div></div>;
  return (
    <div style={{ minHeight: '100vh', background: '#060a14' }}>
      <div className="nf-preview-banner">
        <span><Icon name="eye" size={14} /> Preview of “{state.p.title}” — {state.p.status === 'published' ? 'live version may differ until you republish' : 'not public yet'}</span>
        <span className="nf-actions">
          <span className="nf-devices" role="group" aria-label="Device"><button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button><button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button></span>
          <Link to={`/app/portfolios/${id}/edit`} className="nf-btn nf-btn--sm">Back to editor</Link>
        </span>
      </div>
      <div style={{ padding: 16 }}><DeviceFrame doc={state.p.content} device={device} mode="preview" /></div>
    </div>
  );
}
