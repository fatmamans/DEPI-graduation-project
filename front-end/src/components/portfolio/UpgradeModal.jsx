import { useNavigate } from 'react-router-dom';
import Modal from '../common/Modal.jsx';
import Icon from '../common/Icon.jsx';

export default function UpgradeModal({ reason = 'premium', onClose }) {
  const nav = useNavigate();
  const limit = reason === 'limit';
  return (
    <Modal
      title={limit ? 'You have used all AI generations this month' : 'This is a Premium template'}
      onClose={onClose}
      actions={<><button className="nf-btn" onClick={onClose}>Not now</button><button className="nf-btn nf-btn--primary" onClick={() => nav('/app/plan')}><Icon name="award" size={16} />See Premium</button></>}
    >
      <p className="nf-muted">
        {limit
          ? 'Your monthly allowance resets on the 1st. Premium gives you more generations. Editing your existing portfolios is always free.'
          : 'Premium unlocks all premium templates, more AI generations and advanced customization. Free templates stay free.'}
      </p>
    </Modal>
  );
}
