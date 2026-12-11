import { useId } from 'react';

export function Field({ label, error, hint, children, className = '', action }) {
  return (
    <div className={`nf-field ${className}`}>
      {label && <span className="nf-label">{label}{action}</span>}
      {children}
      {error ? <span className="nf-error" role="alert">{error}</span> : hint ? <span className="nf-hint">{hint}</span> : null}
    </div>
  );
}

export function TextField({ label, error, hint, className, action, ...props }) {
  const id = useId();
  return (
    <div className={`nf-field ${className || ''}`}>
      {label && <label className="nf-label" htmlFor={id}>{label}{action}</label>}
      <input id={id} className="nf-input" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-e` : undefined} {...props} />
      {error ? <span className="nf-error" id={`${id}-e`} role="alert">{error}</span> : hint ? <span className="nf-hint">{hint}</span> : null}
    </div>
  );
}

export function TextArea({ label, error, hint, className, ...props }) {
  const id = useId();
  return (
    <div className={`nf-field ${className || ''}`}>
      {label && <label className="nf-label" htmlFor={id}>{label}</label>}
      <textarea id={id} className="nf-textarea" aria-invalid={error ? 'true' : undefined} {...props} />
      {error ? <span className="nf-error" role="alert">{error}</span> : hint ? <span className="nf-hint">{hint}</span> : null}
    </div>
  );
}

export function SelectField({ label, children, className, ...props }) {
  const id = useId();
  return (
    <div className={`nf-field ${className || ''}`}>
      {label && <label className="nf-label" htmlFor={id}>{label}</label>}
      <select id={id} className="nf-select" {...props}>{children}</select>
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className="nf-switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} disabled={disabled} />
      <span />
    </label>
  );
}
