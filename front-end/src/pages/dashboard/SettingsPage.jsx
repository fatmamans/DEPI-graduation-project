import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../components/common/Modal.jsx';
import { Alert, Skeleton } from '../../components/common/Bits.jsx';
import { Switch, TextField } from '../../components/common/Fields.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { friendlyError } from '../../lib/errors.js';
import { slugify } from '../../lib/portfolioSchema.js';
import { publicUrl } from '../../lib/publicUrl.js';
import { getProfileRow, updateProfileFields } from '../../services/profileService.js';
import { deleteAccount as deleteAccountRequest } from '../../services/accountService.js';

export default function SettingsPage() {
  const { user, signOut, updatePassword } = useAuth();
  const { lang, setLang } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const { data: profile, loading } = useAsync(() => getProfileRow(user.id), [user.id]);
  const [prefs, setPrefs] = useState({ publish_emails: true, quota_reminders: true });
  const [pw, setPw] = useState({ current: '', a: '', b: '' });
  const [pwErr, setPwErr] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [del, setDel] = useState({ open: false, text: '', busy: false, error: '' });

  useEffect(() => { if (profile?.notification_prefs) setPrefs((p) => ({ ...p, ...profile.notification_prefs })); }, [profile]);

  const savePref = async (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try { await updateProfileFields(user.id, { notification_prefs: next }); toast.success('Preference saved.'); }
    catch (e) { setPrefs(prefs); toast.error(friendlyError(e)); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.a.length < 8) return setPwErr('Use at least 8 characters.');
    if (pw.a !== pw.b) return setPwErr('Passwords do not match.');
    setPwBusy(true); setPwErr('');
    try { await updatePassword(pw.a, pw.current); setPw({ current: '', a: '', b: '' }); toast.success('Password updated.'); }
    catch (err) { setPwErr(friendlyError(err)); } finally { setPwBusy(false); }
  };

  const handleDeleteAccount = async () => {
    setDel((d) => ({ ...d, busy: true, error: '' }));
    try { await deleteAccountRequest(); await signOut(); nav('/', { replace: true }); }
    catch (err) { setDel((d) => ({ ...d, busy: false, error: friendlyError(err) })); }
  };

  const suggested = slugify(profile?.full_name || user.email?.split('@')[0] || 'your-name') || 'your-name';

  return (
    <>
      <div className="nf-page-head"><div><h1>Settings</h1><p>Manage your account, publishing defaults, and notifications.</p></div></div>
      {loading ? <Skeleton h={160} /> : (
        <div style={{ display: 'grid', gap: 24, maxWidth: 800 }}>
          <section className="nf-card nf-panel" aria-labelledby="s-acc">
            <div className="nf-panel-head"><h2 id="s-acc">Account &amp; Domain</h2></div>
            <div className="nf-form-grid">
              <TextField label="Account email" value={user.email || ''} readOnly />
              <TextField label="Suggested public address" value={publicUrl(suggested).replace(/^https?:\/\//, '')} readOnly className="nf-mono" hint="You choose the exact address when you publish." />
            </div>
            <div className="nf-mt-16"><label className="nf-label" htmlFor="lang-sel">Language</label>
              <select id="lang-sel" className="nf-select" style={{ maxWidth: 240, marginTop: 6 }} value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="en">English</option><option value="ar">العربية</option></select></div>
          </section>

          <section className="nf-card nf-panel" aria-labelledby="s-pw">
            <div className="nf-panel-head"><h2 id="s-pw">Password</h2></div>
            <form onSubmit={changePassword} className="nf-form-grid" noValidate>
              <TextField label="Current password" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <TextField label="New password" type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} />
              <TextField label="Confirm new password" type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} error={pwErr} />
              <div><button className="nf-btn" type="submit" disabled={pwBusy || !pw.current || !pw.a}>{pwBusy && <span className="nf-spin" />}Update password</button></div>
            </form>
          </section>

          <section className="nf-card nf-panel" aria-labelledby="s-no">
            <div className="nf-panel-head"><h2 id="s-no">Notifications</h2></div>
            <div className="nf-setting-row"><div><strong>Publishing confirmations</strong><p>Receive an email when a portfolio goes live.</p></div><Switch checked={!!prefs.publish_emails} onChange={(v) => savePref('publish_emails', v)} label="Publishing confirmations" /></div>
            <div className="nf-setting-row"><div><strong>Monthly quota reminders</strong><p>Notify me when I reach 2 of 3 monthly generations.</p></div><Switch checked={!!prefs.quota_reminders} onChange={(v) => savePref('quota_reminders', v)} label="Monthly quota reminders" /></div>
            <p className="nf-hint nf-mt-8">Your choices are saved. Emails are sent when the site owner has configured the email provider.</p>
          </section>

          <section className="nf-card nf-panel nf-danger" aria-labelledby="s-del">
            <div><h2 id="s-del">Delete Account</h2><p className="nf-muted">Permanently remove your workspace, saved drafts, and published portfolios.</p></div>
            <button className="nf-btn nf-btn--danger" onClick={() => setDel({ open: true, text: '', busy: false, error: '' })}>Delete Account</button>
          </section>
        </div>
      )}
      {del.open && (
        <Modal title="Delete your account?" onClose={() => !del.busy && setDel({ ...del, open: false })} dismissible={!del.busy}
          actions={<><button className="nf-btn" onClick={() => setDel({ ...del, open: false })} disabled={del.busy}>Cancel</button>
            <button className="nf-btn nf-btn--danger" disabled={del.text !== 'DELETE' || del.busy} onClick={handleDeleteAccount}>{del.busy && <span className="nf-spin" />}Delete forever</button></>}>
          <p className="nf-muted">This permanently deletes your profile, CV, drafts and published portfolios. It cannot be undone.</p>
          <div className="nf-mt-16"><TextField label="Type DELETE to confirm" value={del.text} onChange={(e) => setDel({ ...del, text: e.target.value })} data-autofocus /></div>
          {del.error && <div className="nf-mt-16"><Alert type="error">{del.error}</Alert></div>}
        </Modal>
      )}
    </>
  );
}
