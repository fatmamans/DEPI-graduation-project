import User from '../models/User.js';
import { sendEmail } from './email.service.js';

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

async function deliverIfEnabled(userId, preference, subject, message) {
  try {
    const user = await User.findById(userId).select('email fullName profile.notification_prefs');
    if (!user?.email || user.profile?.notification_prefs?.[preference] === false) return { sent: false, reason: 'disabled_or_missing_email' };
    await sendEmail({
      to: user.email,
      subject,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#202638"><h2>${escapeHtml(subject)}</h2><p>Hello ${escapeHtml(user.fullName || 'there')},</p><p>${escapeHtml(message)}</p><p>— NuraFolio</p></div>`,
    });
    return { sent: true };
  } catch (error) {
    // Notifications are best-effort and must never break the primary user action.
    console.error(`[notification] ${preference} delivery failed:`, error?.code || error?.message || 'unknown_error');
    return { sent: false, reason: error?.code || 'delivery_failed' };
  }
}

export async function sendPublishConfirmation(userId, portfolioTitle, publicUrl) {
  const safeUrl = String(publicUrl || '').trim();
  return deliverIfEnabled(
    userId,
    'publish_emails',
    'Your NuraFolio portfolio is live',
    `Your portfolio “${portfolioTitle}” has been published successfully.${safeUrl ? ` Public link: ${safeUrl}` : ''}`,
  );
}

export async function sendQuotaReminder(userId, { month, used, limit, kind = 'generation' }) {
  const field = kind === 'cv_parse' ? 'cvQuotaReminderMonth' : 'aiQuotaReminderMonth';
  try {
    // Claim the monthly reminder atomically so parallel requests cannot send duplicates.
    const claimed = await User.findOneAndUpdate(
      { _id: userId, [field]: { $ne: month } },
      { $set: { [field]: month } },
      { new: true },
    );
    if (!claimed) return { sent: false, reason: 'already_sent' };

    const label = kind === 'cv_parse' ? 'CV imports' : 'AI generations';
    const result = await deliverIfEnabled(
      userId,
      'quota_reminders',
      'Your NuraFolio monthly quota update',
      `You have used ${used} of ${limit} monthly ${label}. You can review your plan and usage in your NuraFolio dashboard.`,
    );
    // If email is disabled or unavailable, allow a later retry in this month.
    if (!result.sent) await User.updateOne({ _id: userId, [field]: month }, { $unset: { [field]: 1 } });
    return result;
  } catch (error) {
    console.error('[notification] quota reminder failed:', error?.code || error?.message || 'unknown_error');
    return { sent: false, reason: 'notification_error' };
  }
}
