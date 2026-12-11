# Stage 6 — Notification email delivery

## Implemented
- Publishing confirmations are sent after a portfolio is successfully published when `profile.notification_prefs.publish_emails` is enabled.
- AI quota reminders are sent when a Free user reaches 2 of 3 monthly generations, or when a Premium user reaches 80% of the monthly generation quota.
- CV import quota reminders are sent at 80% of the monthly CV parsing quota.
- `profile.notification_prefs.quota_reminders` controls quota reminder delivery.
- MongoDB reminder month markers prevent duplicate reminder emails when concurrent requests reach a threshold.
- Failed or unconfigured notification delivery is best-effort: it does not fail portfolio publishing, AI generation, or CV parsing. Failed reminders can be retried later in the same month.
- Notification messages use the existing Resend adapter configured with `EMAIL_API_KEY` and `EMAIL_FROM`.

## Verification
- Root tests: 17/17 passed.
- `node --check` passed for all Backend `.js` and `.cjs` source files.
- Frontend production build and live Resend/MongoDB tests were not run in this offline environment.

## Configuration
No additional secrets are required beyond the existing Resend environment variables. Configure `EMAIL_API_KEY`, `EMAIL_FROM`, `CLIENT_APP_URL`, and `SITE_URL` in the Backend deployment environment.

## Additional audit fix
- Fixed the Settings account-deletion handler name collision that caused the imported Backend delete request to be shadowed by the page handler.
- Updated the notification settings helper text to reflect that delivery is now implemented and depends on the site's email-provider configuration.
