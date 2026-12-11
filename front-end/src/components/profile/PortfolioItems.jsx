import { Link } from 'react-router-dom';
import MiniPreview from '../portfolio/MiniPreview.jsx';
import { hasUnpublishedChanges } from '../../services/portfolioService.js';
import { publicUrl } from '../../lib/publicUrl.js';

const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} mins ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  if (s < 86400 * 14) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString();
};
const how = (p, templates) => (p.creation_method === 'ai' ? 'AI Prompt' : `Template: ${templates?.find((t) => t.id === p.template_id)?.name ?? 'Custom'}`);

export function DraftCard({ p, templates, actions }) {
  return (
    <article className="nf-card nf-pcard">
      <div className="nf-pcard-thumb"><MiniPreview doc={p.content} height={620} /></div>
      <div className="nf-pcard-body">
        <div className="nf-pcard-title"><h3>{p.title}</h3><span className="nf-badge nf-badge--draft"><span className="nf-dot" />Draft</span></div>
        <p className="nf-muted" style={{ fontSize: 14 }}>{how(p, templates)} · Modified {ago(p.updated_at)}</p>
        <div className="nf-pcard-foot">
          <Link to={`/app/portfolios/${p.id}/edit`} className="nf-btn nf-btn--primary nf-btn--sm">Continue Editing</Link>
          <Link to={`/app/portfolios/${p.id}/preview`} className="nf-btn nf-btn--sm">Preview</Link>
          <button type="button" className="nf-btn nf-btn--ghost nf-btn--sm" onClick={() => actions.duplicate(p)}>Duplicate</button>
          <button type="button" className="nf-btn nf-btn--text-danger nf-btn--sm spacer" onClick={() => actions.askDelete(p)}>Delete</button>
        </div>
      </div>
    </article>
  );
}

export function PublishedRow({ p, actions }) {
  const dirty = hasUnpublishedChanges(p);
  return (
    <article className="nf-card nf-prow">
      <div className="nf-prow-thumb"><MiniPreview doc={p.published_content || p.content} height={300} /></div>
      <div className="info">
        <h3>{p.title}<span className="nf-badge nf-badge--published"><span className="nf-dot" />Published</span>{dirty && <span className="nf-badge nf-badge--warn">Unpublished changes</span>}</h3>
        <a className="url" href={publicUrl(p.slug)} target="_blank" rel="noopener noreferrer">{publicUrl(p.slug).replace(/^https?:\/\//, '')}</a>
        <p className="nf-muted" style={{ fontSize: 12.5, marginTop: 4 }}>Last updated {new Date(p.updated_at).toLocaleDateString()}</p>
      </div>
      <div className="nf-actions">
        <Link to={`/app/portfolios/${p.id}/edit`} className="nf-btn nf-btn--sm">{dirty ? 'Edit & republish' : 'Edit'}</Link>
        <Link to={`/app/portfolios/${p.id}/preview`} className="nf-btn nf-btn--sm">Preview</Link>
        <button type="button" className="nf-btn nf-btn--sm" onClick={() => actions.askUnpublish(p)}>Unpublish</button>
        <button type="button" className="nf-btn nf-btn--sm nf-btn--soft" onClick={() => actions.copyLink(p)}>Copy Public Link</button>
        <button type="button" className="nf-btn nf-btn--text-danger nf-btn--sm" onClick={() => actions.askDelete(p)}>Delete</button>
      </div>
    </article>
  );
}

export function PlanStrip({ plan, onUpgrade }) {
  if (!plan) return <div className="nf-skeleton" style={{ height: 96 }} />;
  const unlimited = plan.limit === null;
  const pct = unlimited ? 100 : Math.min(100, Math.round((plan.used / Math.max(plan.limit, 1)) * 100));
  return (
    <div className="nf-card nf-plan-strip">
      <div className="meter">
        <div className="row">
          <span className={`nf-badge ${plan.plan_code === 'premium' ? 'nf-badge--premium' : ''}`}>{plan.plan_name}</span>
          <span>{unlimited ? `${plan.used} generations used` : `${plan.used}/${plan.limit} generations used`}</span>
        </div>
        <div className="nf-progress" role="progressbar" aria-valuenow={plan.used} aria-valuemin={0} aria-valuemax={plan.limit ?? plan.used} aria-label="Generations used"><div style={{ width: `${pct}%` }} /></div>
        <small>{unlimited ? 'Unlimited generations this month' : `${plan.remaining} generation${plan.remaining === 1 ? '' : 's'} remaining this month`} · Resets {new Date(plan.resets_on).toLocaleDateString()} · Editing is always free</small>
      </div>
      {plan.plan_code !== 'premium' && <Link to="/app/plan" className="nf-btn" onClick={onUpgrade}>Upgrade Plan</Link>}
    </div>
  );
}
