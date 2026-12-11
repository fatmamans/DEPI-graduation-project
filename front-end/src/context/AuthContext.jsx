import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, hasToken, login, logout, register, resendVerification as resendVerificationRequest, requestPasswordReset as requestResetRequest, resetPassword, changePassword } from '../services/authService.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(() => Boolean(new URLSearchParams(window.location.search).get('token')));

  const refreshUser = useCallback(async () => {
    if (!hasToken()) { setUser(null); setLoading(false); return null; }
    try { const current = await getMe(); setUser(current); return current; }
    catch (error) { logout(); setUser(null); if (error.code !== 'network') throw error; return null; }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let alive = true;
    if (!hasToken()) { setUser(null); setLoading(false); return undefined; }
    getMe().then((current) => { if (alive) setUser(current); })
      .catch(() => { logout(); if (alive) setUser(null); })
      .finally(() => { if (alive) setLoading(false); });
    const onUnauthorized = () => { setUser(null); setRecovery(false); };
    window.addEventListener('nurafolio:unauthorized', onUnauthorized);
    return () => { alive = false; window.removeEventListener('nurafolio:unauthorized', onUnauthorized); };
  }, []);

  const signUp = useCallback(async (details) => {
    const result = await register(details); setUser(null); setRecovery(false);
    return result;
  }, []);
  const signIn = useCallback(async (details) => { const nextUser = await login(details); setUser(nextUser); setRecovery(false); return nextUser; }, []);
  const signOut = useCallback(async () => { logout(); setUser(null); setRecovery(false); }, []);
  const requestPasswordReset = useCallback(async (email) => requestResetRequest(email), []);
  const updatePassword = useCallback(async (password, tokenOrCurrentPassword) => {
    if (recovery) { await resetPassword(password, tokenOrCurrentPassword || new URLSearchParams(window.location.search).get('token')); setRecovery(false); return; }
    return changePassword(password, tokenOrCurrentPassword);
  }, [recovery]);
  const resendVerification = useCallback(async (email) => resendVerificationRequest(email), []);

  const session = useMemo(() => user ? { user, access_token: 'managed-by-backend' } : null, [user]);
  const value = useMemo(() => ({
    configured: true, session, user, loading, recovery,
    signUp, signIn, signOut, requestPasswordReset, updatePassword, resendVerification, refreshUser,
  }), [session, user, loading, recovery, signUp, signIn, signOut, requestPasswordReset, updatePassword, resendVerification, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
