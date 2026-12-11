import mongoose from 'mongoose';
const schema = new mongoose.Schema({ id: { type: String, unique: true, required: true }, type: String }, { timestamps: true });
export default mongoose.model('StripeEvent', schema);
