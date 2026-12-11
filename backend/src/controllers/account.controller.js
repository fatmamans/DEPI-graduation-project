import Portfolio from '../models/Portfolio.js';
import User from '../models/User.js';
import { deleteUserStoredFiles } from '../services/storage.service.js';
import Payment from '../models/Payment.js';

export async function deleteAccount(req, res, next) {
  try {
    if (req.body.confirm !== 'DELETE') return res.status(400).json({ message: 'Type DELETE to confirm.' });
    if (req.user.plan_code === 'premium') {
      return res.status(409).json({ code: 'active_subscription', message: 'Cancel your Premium subscription before deleting your account.' });
    }
    await Portfolio.deleteMany({ userId: req.user._id });
    await deleteUserStoredFiles(req.user._id);
    await Payment.deleteMany({ userId: req.user._id });
    await User.deleteOne({ _id: req.user._id });
    return res.json({ ok: true });
  } catch (error) { return next(error); }
}
