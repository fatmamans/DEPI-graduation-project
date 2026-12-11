import mongoose from 'mongoose';
const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  stripeSessionId: { type: String, unique: true, sparse: true },
  stripeInvoiceId: { type: String, unique: true, sparse: true },
  amount: { type: Number, default: 0 }, currency: { type: String, default: 'usd' },
  plan: { type: String, default: 'premium' }, status: { type: String, default: 'pending' },
  paidAt: { type: Date, default: null }, createdAt: { type: Date, default: Date.now },
}, { timestamps: true });
export default mongoose.model('Payment', paymentSchema);
