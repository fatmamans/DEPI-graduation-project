import mongoose from 'mongoose';
const portfolioSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  slug: { type: String, default: undefined, lowercase: true, trim: true },
  status: { type: String, enum: ['draft','published'], default: 'draft' },
  creation_method: { type: String, enum: ['template','ai'], default: 'template' },
  template_id: { type: String, default: null },
  prompt: { type: String, maxlength: 4000, default: null },
  content: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
  published_content: { type: mongoose.Schema.Types.Mixed, default: null },
  published_at: { type: Date, default: null },
}, { timestamps: true });
portfolioSchema.index(
  { slug: 1 },
  {
    unique: true,
    partialFilterExpression: { slug: { $type: 'string' } },
    collation: { locale: 'en', strength: 2 },
  }
);
portfolioSchema.index({ userId: 1, updatedAt: -1 });
export default mongoose.model('Portfolio', portfolioSchema);
