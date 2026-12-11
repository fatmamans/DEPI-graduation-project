import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '../../components/common/Logo.jsx';
import Icon from '../../components/common/Icon.jsx';
import LanguageSwitch from '../../components/common/LanguageSwitch.jsx';
import { Alert } from '../../components/common/Bits.jsx';
import { TextField } from '../../components/common/Fields.jsx';
import SetupNotice from '../../components/layout/SetupNotice.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { friendlyError } from '../../lib/errors.js';

const TABS = [['login', '/login', 'Login'], ['signup', '/signup', 'Sign Up'], ['forgot', '/forgot-password', 'Forgot'], ['reset', '/reset-password', 'Reset']];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ mode }) {
  const auth = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [params] = useSearchParams();
  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState(false);

  if (!auth.configured) return <SetupNotice />;
  const from = loc.state?.from || (params.get('plan') === 'premium' ? '/app/plan' : '/app');
  // Already signed in (and not in the middle of a password reset) -> go to the dashboard.
  if (auth.user && !auth.recovery && mode !== 'reset') return <Navigate to={from} replace />;

  const set = (k) => (e) => { setValues((v) => ({ ...v, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (mode === 'signup' && values.fullName.trim().length < 2) e.fullName = 'Please enter your name.';
    if (['login', 'signup', 'forgot'].includes(mode) && !EMAIL_RE.test(values.email.trim())) e.email = 'Enter a valid email address.';
    if (['login', 'signup', 'reset'].includes(mode)) {
      if (!values.password) e.password = 'Enter your password.';
      else if (mode !== 'login' && values.password.length < 8) e.password = 'Use at least 8 characters.';
    }
    if (['signup', 'reset'].includes(mode) && values.confirm !== values.password) e.confirm = 'Passwords do not match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (busy || !validate()) return;
    setBusy(true); setFormError(''); setNotice(null); setUnverified(false);
    const email = values.email.trim();
    try {
      if (mode === 'login') {
        await auth.signIn({ email, password: values.password });
        nav(from, { replace: true });
      } else if (mode === 'signup') {
        const { needsVerification } = await auth.signUp({ email, password: values.password, fullName: values.fullName.trim() });
        if (needsVerification) setNotice({ type: 'success', text: `We sent a verification link to ${email}. Open it, then sign in.` });
        else nav(from, { replace: true });
      } else if (mode === 'forgot') {
        await auth.requestPasswordReset(email);
        setNotice({ type: 'success', text: 'If an account exists for that email, a reset link is on its way.' });
      } else {
        await auth.updatePassword(values.password, params.get('token'));
        nav('/login?password=updated', { replace: true });
      }
    } catch (err) {
      if (/Email not confirmed/i.test(err.message || '')) setUnverified(true);
      setFormError(friendlyError(err));
    } finally { setBusy(false); }
  };

  const resend = async () => {
    try { await auth.resendVerification(values.email.trim()); setNotice({ type: 'success', text: 'Verification email sent again.' }); setFormError(''); setUnverified(false); }
    catch (err) { setFormError(friendlyError(err)); }
  };

  const titles = {
    login: ['Sign in to NuraFolio', 'Access your drafts, CV profile, and published portfolios.', 'Sign in'],
    signup: ['Create your free account', 'Start with 3 free AI generations every month.', 'Create account'],
    forgot: ['Reset your password', 'Enter your email and we will send you a reset link.', 'Send reset link'],
    reset: ['Choose a new password', 'Pick a strong password you have not used before.', 'Update password'],
  }[mode];
  const resetBlocked = mode === 'reset' && !auth.recovery && !auth.user;

  return (
    <div className="nf-auth">
      <div className="nf-auth-top"><Logo /><div className="nf-actions"><LanguageSwitch /><Link to="/" className="back"><Icon name="arrowLeft" size={16} flip />Back to home</Link></div></div>
      <main className="nf-auth-main" id="main">
        <div className="nf-auth-box">
          <div className="nf-tabs" role="tablist" aria-label="Account">
            {TABS.map(([m, to, label]) => <Link key={m} to={to} role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''}>{label}</Link>)}
          </div>
          <div className="nf-auth-card">
            <h1>{titles[0]}</h1><p className="sub">{titles[1]}</p>
            {resetBlocked ? (
              <div className="nf-mt-24"><Alert type="info">Open the reset link from your email to choose a new password. Need a link? <Link to="/forgot-password" className="nf-link">Request one</Link>.</Alert></div>
            ) : (
              <form onSubmit={submit} noValidate>
                {formError && <Alert type="error" action={unverified && <button type="button" className="nf-btn nf-btn--sm" onClick={resend}>Resend email</button>}>{formError}</Alert>}
                {params.get('password') === 'updated' && <Alert type="success">Password updated successfully. You can now sign in.</Alert>}
                {params.get('verified') === 'success' && <Alert type="success">Email verified successfully. You can now sign in.</Alert>}
                {params.get('verified') === 'invalid' && <Alert type="error">This verification link is invalid or expired. Request a new one below.</Alert>}
                {notice && <Alert type={notice.type}>{notice.text}{mode === 'reset' && <> <Link to="/login" className="nf-link">Go to sign in</Link></>}</Alert>}
                {mode === 'signup' && <TextField label="Full name" autoComplete="name" value={values.fullName} onChange={set('fullName')} error={errors.fullName} />}
                {mode !== 'reset' && <TextField label="Email address" type="email" autoComplete="email" inputMode="email" value={values.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />}
                {mode !== 'forgot' && (
                  <TextField
                    label={mode === 'reset' ? 'New password' : 'Password'} type="password" value={values.password} onChange={set('password')} error={errors.password}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    action={mode === 'login' ? <Link to="/forgot-password" className="nf-link" style={{ fontSize: 12 }}>Forgot password?</Link> : null}
                  />
                )}
                {['signup', 'reset'].includes(mode) && <TextField label="Confirm password" type="password" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} />}
                <button type="submit" className="nf-btn nf-btn--primary nf-btn--lg nf-btn--block" disabled={busy}>{busy && <span className="nf-spin" />}{titles[2]}</button>
                {mode === 'login' && <p className="nf-auth-foot">New to NuraFolio? <Link to="/signup" className="nf-link">Create a free account</Link></p>}
                {mode === 'signup' && <p className="nf-auth-foot">Already have an account? <Link to="/login" className="nf-link">Sign in</Link></p>}
                {mode === 'forgot' && <p className="nf-auth-foot"><Link to="/login" className="nf-link">Back to sign in</Link></p>}
              </form>
            )}
          </div>
        </div>
      </main>
      <p className="nf-auth-copy">© {new Date().getFullYear()} NuraFolio</p>
    </div>
  );
}
