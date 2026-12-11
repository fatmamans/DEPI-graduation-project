import { Link } from 'react-router-dom';
import { DraftCard, PlanStrip, PublishedRow } from '../../components/profile/PortfolioItems.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/Bits.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { usePortfolioActions } from '../../hooks/usePortfolioActions.jsx';
import { friendlyError } from '../../lib/errors.js';
import { listTemplates } from '../../services/catalogService.js';
import { listPortfolios } from '../../services/portfolioService.js';
import { getCvSignedUrl, getProfileRow } from '../../services/profileService.js';

export default function DashboardHome() {
  const { user } = useAuth();
  const { plan } = usePlan();
  const toast = useToast();
  const prof = useAsync(() => getProfileRow(user.id), [user.id]);
  const list = useAsync(async () => { const [p, t] = await Promise.all([listPortfolios(), listTemplates()]); return { p, t }; }, []);
  const actions = usePortfolioActions(list.reload);

  const profile = prof.data;
  const first = (profile?.full_name || '').split(' ')[0];
  const drafts = (list.data?.p || []).filter((p) => p.status === 'draft');
  const published = (list.data?.p || []).filter((p) => p.status === 'published');

  const viewCv = async () => {
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      const url = await getCvSignedUrl(profile.cv_path);
      if (tab) tab.location.href = url;
      else { const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.click(); }
    } catch (e) { tab?.close(); toast.error(friendlyError(e)); }
  };

  return (
    <>
      <div className="nf-page-head">
        <div><h1>Welcome back{first ? `, ${first}` : ''}!</h1><p>Your workspace is ready. Manage your information and portfolios.</p></div>
        <Link to="/app/create" className="nf-btn nf-btn--primary"><Icon name="plus" size={16} />Create New Portfolio</Link>
      </div>

      <section className="nf-block" aria-labelledby="h-cv">
        <div className="nf-block-head"><h2 id="h-cv">My CV &amp; Profile</h2></div>
        {prof.loading ? <Skeleton h={96} /> : prof.error ? <ErrorState error={{ message: friendlyError(prof.error) }} onRetry={prof.reload} /> : (
          <div className="nf-card nf-profile-card">
            <div className="nf-avatar" style={{ width: 52, height: 52 }}>{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : (profile?.full_name || user.email || '?').charAt(0).toUpperCase()}</div>
            <div className="info">
              <h3>{profile?.full_name || 'Add your name'}{profile?.cv_path ? <span className="nf-badge nf-badge--ok">CV Uploaded</span> : <span className="nf-badge nf-badge--warn">No CV yet</span>}</h3>
              <p className="nf-muted">{[profile?.headline, profile?.email].filter(Boolean).join(' · ') || 'Complete your profile so AI can use real information.'}</p>
              <p className="nf-muted" style={{ fontSize: 12.5 }}>Last updated {profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString() : '—'}</p>
            </div>
            <div className="nf-actions">
              {profile?.cv_path && <button type="button" className="nf-btn nf-btn--sm" onClick={viewCv}>View CV</button>}
              <Link to="/app/profile" className="nf-btn nf-btn--sm">Edit Profile</Link>
              <Link to="/app/profile" className="nf-btn nf-btn--sm nf-btn--soft">{profile?.cv_path ? 'Replace CV' : 'Upload CV'}</Link>
            </div>
          </div>
        )}
      </section>

      <section className="nf-block" aria-labelledby="h-dr">
        <div className="nf-block-head"><h2 id="h-dr">My Drafts</h2>{drafts.length > 2 && <Link to="/app/drafts" className="nf-linkbtn">View all</Link>}</div>
        {list.loading ? <div className="nf-pcards"><Skeleton h={300} /><Skeleton h={300} /></div> : list.error ? <ErrorState error={{ message: friendlyError(list.error) }} onRetry={list.reload} /> : drafts.length === 0 ? (
          <EmptyState title="No drafts yet" text="Start a portfolio from a template or describe one to the AI." action={<Link to="/app/create" className="nf-btn nf-btn--primary">Create your first portfolio</Link>} />
        ) : <div className="nf-pcards">{drafts.slice(0, 2).map((p) => <DraftCard key={p.id} p={p} templates={list.data.t} actions={actions} />)}</div>}
      </section>

      <section className="nf-block" aria-labelledby="h-po">
        <div className="nf-block-head"><h2 id="h-po">My Portfolios</h2>{published.length > 3 && <Link to="/app/portfolios" className="nf-linkbtn">View all</Link>}</div>
        {list.loading ? <Skeleton h={110} /> : published.length === 0 ? (
          <EmptyState title="Nothing published yet" text="Open a draft, preview it, then publish to get a public link." />
        ) : published.slice(0, 3).map((p) => <PublishedRow key={p.id} p={p} actions={actions} />)}
      </section>

      <section className="nf-block" aria-labelledby="h-pl">
        <div className="nf-block-head"><h2 id="h-pl">My Plan</h2></div>
        <PlanStrip plan={plan} />
      </section>
      {actions.dialog}
    </>
  );
}
