import { useEffect, useRef, useState } from 'react';
import PortfolioRenderer from './PortfolioRenderer.jsx';

// A real, scaled-down render of a portfolio document (used for template/draft thumbnails).
// Rendered at 1280px wide and scaled to fit its container.
export default function MiniPreview({ doc, height = 420 }) {
  const box = useRef(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const update = () => setScale(el.clientWidth / 1280 || 0.3);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="nf-tpl-thumb" aria-hidden="true" style={{ position: 'absolute', inset: 0, aspectRatio: 'auto', border: 0 }}>
      <div className="nf-tpl-thumb-inner" style={{ transform: `scale(${scale})`, height }}>
        <PortfolioRenderer doc={doc} mode="preview" />
      </div>
    </div>
  );
}
