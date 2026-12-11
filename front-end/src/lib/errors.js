// Turns Supabase / Edge Function / Postgres errors into messages a user can act on.
export class ApiError extends Error {
  constructor(code, message, extra = {}) {
    super(message || code);
    this.code = code;
    this.extra = extra;
  }
}

const MESSAGES = {
  slug_taken: 'That address is already taken. Try another one.',
  slug_invalid: 'Use 3–40 lowercase letters, numbers and single hyphens.',
  premium_required: 'This needs the Premium plan.',
  limit_reached: 'You have used all your AI generations for this month.',
  in_progress: 'Another generation is still running. Please wait a moment.',
  ai_not_configured: 'AI is not configured on the NuraFolio Backend yet. Add the AI settings to the Backend environment.',
  ai_failed: 'The AI request failed. You were not charged — please try again.',
  cv_unreadable: 'We could not read text from this CV. Scanned/image-only PDFs are not supported yet.',
  cv_parse_limit: 'You reached this month\'s CV import limit.',
  payments_not_configured: 'Payments are not set up yet. Premium checkout will be available soon.',
  already_premium: 'You already have Premium.',
  not_enough_info: 'Add some information about yourself first.',
  unauthorized: 'Please sign in again.',
  not_authenticated: 'Please sign in again.',
  nothing_new: 'The AI could not improve this section using your facts. You were not charged.',
  active_subscription: 'Cancel your Premium subscription before deleting your account.',
  feature_not_configured: 'This feature is not available yet. It will be enabled after the Backend migration is completed.',
  network: 'Cannot connect to the NuraFolio Backend. Check that the server is running and try again.',
};

export function friendlyError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const code = err.code && MESSAGES[err.code] ? err.code : Object.keys(MESSAGES).find((k) => String(err.message || '').includes(k));
  if (code) return MESSAGES[code];
  if (err.message === 'Failed to fetch') return 'Network problem. Check your connection and try again.';
  const msg = String(err.message || '');
  if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password.';
  if (/Email not confirmed/i.test(msg)) return 'Please verify your email first. Check your inbox.';
  if (/already registered|already been registered/i.test(msg)) return 'An account with this email already exists. Try signing in.';
  if (/Password should be at least/i.test(msg)) return 'Password must be at least 8 characters.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.';
  if (/row-level security|permission denied/i.test(msg)) return 'You do not have permission to do that.';
  return msg && msg.length < 160 ? msg : fallback;
}
