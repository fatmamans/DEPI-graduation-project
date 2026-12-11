import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  full_name: { type: String, default: '', maxlength: 120 },
  headline: { type: String, default: '', maxlength: 160 },
  email: { type: String, default: '', maxlength: 254 },
  phone: { type: String, default: '', maxlength: 40 },
  location: { type: String, default: '', maxlength: 120 },
  summary: { type: String, default: '', maxlength: 3000 },
  avatar_url: { type: String, default: '', maxlength: 600 },
  social_links: { type: mongoose.Schema.Types.Mixed, default: {} },
  skills: { type: [String], default: [] },
  experiences: { type: [mongoose.Schema.Types.Mixed], default: [] },
  education: { type: [mongoose.Schema.Types.Mixed], default: [] },
  projects: { type: [mongoose.Schema.Types.Mixed], default: [] },
  services: { type: [mongoose.Schema.Types.Mixed], default: [] },
  testimonials: { type: [mongoose.Schema.Types.Mixed], default: [] },
  preferred_language: { type: String, enum: ['en','ar'], default: 'en' },
  cv_path: { type: String, default: '' },
  cv_filename: { type: String, default: '' },
  cv_uploaded_at: { type: Date, default: null },
  cv_parsed_at: { type: Date, default: null },
  notification_prefs: { type: mongoose.Schema.Types.Mixed, default: () => ({ publish_emails: true, quota_reminders: true }) },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  emailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: { type: String, select: false },
  emailVerificationExpires: { type: Date, select: false },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
  stripeCustomerId: { type: String, default: '' },
  stripeSubscriptionId: { type: String, default: '' },
  subscription: { type: mongoose.Schema.Types.Mixed, default: null },
  profile: { type: profileSchema, default: () => ({}) },
  plan_code: { type: String, enum: ['free', 'premium'], default: 'free' },
  ai_usage_month: { type: String, default: '' },
  ai_usage_count: { type: Number, default: 0 },
  cv_parse_month: { type: String, default: '' },
  cv_parse_count: { type: Number, default: 0 },
  aiQuotaReminderMonth: { type: String, default: '' },
  cvQuotaReminderMonth: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
