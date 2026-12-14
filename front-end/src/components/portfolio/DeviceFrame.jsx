import PortfolioRenderer from './PortfolioRenderer.jsx';

// Desktop / mobile preview of a document. The mobile frame is a real 390px container, so the
// renderer's container queries produce the same layout a phone would.
export default function DeviceFrame({ doc, device = 'desktop', mode = 'preview', selectedId, onSelect }) {
  return (
    <div className={`nf-device ${device === 'mobile' ? 'is-mobile' : ''}`} data-portfolio-export="true">
      <PortfolioRenderer doc={doc} mode={mode} selectedId={selectedId} onSelect={onSelect} />
    </div>
  );
}
