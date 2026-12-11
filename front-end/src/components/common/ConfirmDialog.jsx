import Modal from './Modal.jsx';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel, children }) {
  return (
    <Modal
      title={title}
      onClose={busy ? undefined : onCancel}
      dismissible={!busy}
      actions={(
        <>
          <button type="button" className="nf-btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className={`nf-btn ${danger ? 'nf-btn--danger' : 'nf-btn--primary'}`} onClick={onConfirm} disabled={busy} data-autofocus>
            {busy && <span className="nf-spin" />}{confirmLabel}
          </button>
        </>
      )}
    >
      <p className="nf-muted">{message}</p>
      {children}
    </Modal>
  );
}
