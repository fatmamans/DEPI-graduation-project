import { useState } from 'react';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { friendlyError } from '../lib/errors.js';
import { publicUrl } from '../lib/publicUrl.js';
import { deletePortfolio, duplicatePortfolio, unpublishPortfolio } from '../services/portfolioService.js';

// Shared delete / unpublish / duplicate / copy-link behaviour with confirmation dialogs.
export function usePortfolioActions(onChanged) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(null); // {kind, p}
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      if (confirm.kind === 'delete') { await deletePortfolio(confirm.p.id); toast.success('Portfolio deleted.'); }
      if (confirm.kind === 'unpublish') { await unpublishPortfolio(confirm.p.id); toast.success('Unpublished. The public link no longer works.'); }
      setConfirm(null);
      await onChanged?.();
    } catch (e) { toast.error(friendlyError(e)); } finally { setBusy(false); }
  };

  const duplicate = async (p) => {
    try { await duplicatePortfolio(p.id); toast.success('Duplicated as a new draft.'); await onChanged?.(); }
    catch (e) { toast.error(friendlyError(e)); }
  };

  const copyLink = async (p) => {
    try { await navigator.clipboard.writeText(publicUrl(p.slug)); toast.success('Public link copied.'); }
    catch { toast.info(publicUrl(p.slug)); }
  };

  const dialog = confirm && (
    <ConfirmDialog
      busy={busy} danger onCancel={() => setConfirm(null)} onConfirm={run}
      title={confirm.kind === 'delete' ? 'Delete this portfolio?' : 'Unpublish this portfolio?'}
      confirmLabel={confirm.kind === 'delete' ? 'Delete' : 'Unpublish'}
      message={confirm.kind === 'delete'
        ? `"${confirm.p.title}" will be permanently deleted${confirm.p.status === 'published' ? ' and its public link will stop working' : ''}. This cannot be undone.`
        : `"${confirm.p.title}" will no longer be visible to visitors. Your draft is kept and you can publish it again.`}
    />
  );

  return { dialog, askDelete: (p) => setConfirm({ kind: 'delete', p }), askUnpublish: (p) => setConfirm({ kind: 'unpublish', p }), duplicate, copyLink };
}
