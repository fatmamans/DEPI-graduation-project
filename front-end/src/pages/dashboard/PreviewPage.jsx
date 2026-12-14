import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DeviceFrame from '../../components/portfolio/DeviceFrame.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ErrorState, PageLoader } from '../../components/common/Bits.jsx';
import { friendlyError } from '../../lib/errors.js';
import { downloadPortfolioPdf } from '../../lib/exportPortfolioPdf.js';
import { getPortfolio } from '../../services/portfolioService.js';
import { useToast } from '../../context/ToastContext.jsx';

// Shows the SAVED working copy exactly as visitors will see it once published.
export default function PreviewPage() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true });
  const [device, setDevice] = useState('desktop');
  const [exporting, setExporting] = useState(false);
  const toast = useToast();
  useEffect(() => { getPortfolio(id).then((p) => setState({ p })).catch((e) => setState({ error: e })); }, [id]);
  if (state.loading) return <PageLoader />;
  if (state.error || !state.p) return <div className="nf-center-screen"><div style={{ maxWidth: 420 }}><ErrorState error={{ message: state.error ? friendlyError(state.error) : 'Portfolio not found.' }} /><Link className="nf-btn nf-mt-16" to="/app">Back to dashboard</Link></div></div>;
  const exportPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadPortfolioPdf({ slug: state.p.slug, title: state.p.title });
    } catch (error) {
      toast.error(error?.message || 'Could not export this portfolio as PDF.');
    } finally {
      setExporting(false);
    }
  };
  return (
    <div style={{ minHeight: '100vh', background: '#060a14' }}>
      <div className="nf-preview-banner">
        <span><Icon name="eye" size={14} /> Preview of “{state.p.title}” — {state.p.status === 'published' ? 'live version may differ until you republish' : 'not public yet'}</span>
        <span className="nf-actions">
          <span className="nf-devices" role="group" aria-label="Device"><button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button><button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button></span>
          <button type="button" className="nf-btn nf-btn--sm" onClick={exportPdf} disabled={exporting}>{exporting ? 'Saving PDF...' : 'Save PDF'}</button>
          <Link to={`/app/portfolios/${id}/edit`} className="nf-btn nf-btn--sm">Back to editor</Link>
        </span>
      </div>
      <div style={{ padding: 16 }}><DeviceFrame doc={state.p.content} device={device} mode="preview" /></div>
    </div>
  );
}
