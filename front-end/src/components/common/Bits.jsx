import Icon from './Icon.jsx';

export const Spinner = () => <span className="nf-spin" role="status" aria-label="Loading" />;

export function Busy({ busy, children }) {
  return <>{busy && <span className="nf-spin" aria-hidden="true" />}{children}</>;
}

export function PageLoader({ label = 'Loading…' }) {
  return <div className="nf-center-screen"><div><Spinner /><p className="nf-muted nf-mt-8">{label}</p></div></div>;
}

export function Alert({ type = 'info', children, action }) {
  return (
    <div className={`nf-alert nf-alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon name={type === 'success' ? 'checkCircle' : 'alert'} size={18} />
      <div style={{ flex: 1 }}>{children}</div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return <div className="nf-empty"><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export function ErrorState({ error, onRetry }) {
  return (
    <Alert type="error" action={onRetry && <button className="nf-btn nf-btn--sm" onClick={onRetry}>Try again</button>}>
      {error?.message || 'Something went wrong.'}
    </Alert>
  );
}

export const Skeleton = ({ h = 120 }) => <div className="nf-skeleton" style={{ height: h }} />;

export function TemplateBadge({ premium, label }) {
  return premium
    ? <span className="nf-badge nf-badge--premium"><Icon name="award" size={12} />{label?.premium ?? 'Premium'}</span>
    : <span className="nf-badge nf-badge--free">{label?.free ?? 'Free'}</span>;
}
