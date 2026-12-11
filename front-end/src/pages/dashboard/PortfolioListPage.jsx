import { Link } from 'react-router-dom';
import { DraftCard, PublishedRow } from '../../components/profile/PortfolioItems.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/Bits.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { usePortfolioActions } from '../../hooks/usePortfolioActions.jsx';
import { friendlyError } from '../../lib/errors.js';
import { listTemplates } from '../../services/catalogService.js';
import { listPortfolios } from '../../services/portfolioService.js';

// kind="drafts" -> unpublished work in progress; kind="published" -> live portfolios.
export default function PortfolioListPage({ kind }) {
  const list = useAsync(async () => { const [p, t] = await Promise.all([listPortfolios(), listTemplates()]); return { p, t }; }, []);
  const actions = usePortfolioActions(list.reload);
  const drafts = kind === 'drafts';
  const rows = (list.data?.p || []).filter((p) => (drafts ? p.status === 'draft' : p.status === 'published'));

  return (
    <>
      <div className="nf-page-head">
        <div><h1>{drafts ? 'My Drafts' : 'My Portfolios'}</h1><p>{drafts ? 'Unfinished portfolios. Continue editing any time — editing is always free.' : 'Portfolios that are live. Visitors only see what you last published.'}</p></div>
        <Link to="/app/create" className="nf-btn nf-btn--primary"><Icon name="plus" size={16} />Create New Portfolio</Link>
      </div>
      {list.loading && <div className="nf-pcards"><Skeleton h={300} /><Skeleton h={300} /></div>}
      {list.error && <ErrorState error={{ message: friendlyError(list.error) }} onRetry={list.reload} />}
      {!list.loading && !list.error && rows.length === 0 && (
        <EmptyState
          title={drafts ? 'No drafts' : 'No published portfolios'}
          text={drafts ? 'Create a portfolio and it will be saved here as a draft.' : 'Publish a draft to get a public link you can share.'}
          action={<Link to={drafts ? '/app/create' : '/app/drafts'} className="nf-btn nf-btn--primary">{drafts ? 'Create a portfolio' : 'Go to drafts'}</Link>}
        />
      )}
      {drafts
        ? <div className="nf-pcards">{rows.map((p) => <DraftCard key={p.id} p={p} templates={list.data.t} actions={actions} />)}</div>
        : rows.map((p) => <PublishedRow key={p.id} p={p} actions={actions} />)}
      {actions.dialog}
    </>
  );
}
