import { useEffect, useState } from 'react';
import Icon from '../common/Icon.jsx';
import { Alert } from '../common/Bits.jsx';
import { TextField } from '../common/Fields.jsx';
import { ApiError, friendlyError } from '../../lib/errors.js';
import { isSectionEmpty, isValidSlug, slugify } from '../../lib/portfolioSchema.js';
import { publicUrl } from '../../lib/publicUrl.js';
import { checkSlug, hasUnpublishedChanges, publishPortfolio, unpublishPortfolio } from '../../services/portfolioService.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function PublishPanel({ portfolio, doc, dirty, onSaveFirst, onChanged }) {
  const toast = useToast();
  const hero = doc.sections.find((s) => s.type === 'hero');
  const [slug, setSlug] = useState(portfolio.slug || slugify(hero?.data.name) || slugify(portfolio.title));
  const [avail, setAvail] = useState(null); // null | 'checking' | true | false
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const live = portfolio.status === 'published';
  const changed = hasUnpublishedChanges(portfolio) || (live && dirty);

  useEffect(() => {
    const s = slug.trim().toLowerCase();
    if (!isValidSlug(s)) { setAvail(false); return undefined; }
    if (s === portfolio.slug) { setAvail(true); return undefined; }
    setAvail('checking');
    const id = setTimeout(() => checkSlug(s, portfolio.id).then(setAvail).catch(() => setAvail(null)), 450);
    return () => clearTimeout(id);
  }, [slug, portfolio.id, portfolio.slug]);

  const content = doc.sections.filter((s) => s.type !== 'hero' && s.visible && !isSectionEmpty(s));
  const checks = [
    [!!hero?.data.name, 'Your name is filled in', true],
    [content.length > 0, 'At least one content section is visible and filled', true],
    [!!doc.sections.find((s) => s.type === 'contact' && s.visible && !isSectionEmpty(s)) || !!hero?.data.ctaHref, 'Visitors have a way to contact you', false],
  ];
  const blocked = checks.some(([ok, , required]) => required && !ok) || avail !== true;

  const publish = async () => {
    setBusy(true); setError('');
    try {
      if (dirty) await onSaveFirst();
      await publishPortfolio(portfolio.id, slug.trim().toLowerCase());
      toast.success(live ? 'Republished. Your live site is updated.' : 'Published! Your portfolio is live.');
      await onChanged();
    } catch (e) { setError(e instanceof ApiError ? friendlyError(e) : friendlyError(e)); } finally { setBusy(false); }
  };
  const unpublish = async () => {
    setBusy(true);
    try { await unpublishPortfolio(portfolio.id); toast.success('Unpublished.'); await onChanged(); } catch (e) { setError(friendlyError(e)); } finally { setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(publicUrl(portfolio.slug)); toast.success('Link copied.'); } catch { toast.info(publicUrl(portfolio.slug)); } };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="nf-actions">
        <span className={`nf-badge ${live ? 'nf-badge--published' : 'nf-badge--draft'}`}><span className="nf-dot" />{live ? 'Published' : 'Draft'}</span>
        {live && changed && <span className="nf-badge nf-badge--warn">Unpublished changes</span>}
      </div>
      {live && (
        <div className="nf-card--inner">
          <a className="nf-link nf-mono" style={{ fontSize: 13, overflowWrap: 'anywhere' }} href={publicUrl(portfolio.slug)} target="_blank" rel="noopener noreferrer">{publicUrl(portfolio.slug)}</a>
          <div className="nf-actions nf-mt-8"><button className="nf-btn nf-btn--sm" onClick={copy}><Icon name="copy" size={14} />Copy link</button>
            <a className="nf-btn nf-btn--sm" href={publicUrl(portfolio.slug)} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} />Open</a></div>
        </div>
      )}
      <ul className="nf-checklist" style={{ display: 'grid', gap: 8 }}>
        {checks.map(([ok, label, required]) => <li key={label} className={ok ? 'ok' : 'bad'}><Icon name={ok ? 'checkCircle' : 'alert'} size={16} />{label}{!ok && !required ? ' (recommended)' : ''}</li>)}
      </ul>
      <TextField label="Public address" className="nf-mono" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} maxLength={40}
        error={avail === false ? (isValidSlug(slug) ? 'That address is taken.' : 'Use 3–40 lowercase letters, numbers and single hyphens.') : undefined}
        hint={avail === 'checking' ? 'Checking…' : avail === true ? `✓ Available — ${publicUrl(slug || 'your-name')}` : `${publicUrl('your-name')}`} />
      {error && <Alert type="error">{error}</Alert>}
      {dirty && <p className="nf-hint">You have unsaved changes — they will be saved first.</p>}
      <button type="button" className="nf-btn nf-btn--primary nf-btn--lg" disabled={busy || blocked} onClick={publish}>{busy && <span className="nf-spin" />}<Icon name="rocket" size={16} />{live ? 'Republish changes' : 'Publish'}</button>
      {live && <button type="button" className="nf-btn" disabled={busy} onClick={unpublish}>Unpublish</button>}
      <p className="nf-hint">Visitors always see the last published version. Editing never changes your live site until you republish.</p>
    </div>
  );
}
