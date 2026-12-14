
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  getMe,
  hasToken,
  login,
  logout,
  register,
  resendVerification as resendVerificationRequest,
  requestPasswordReset as requestResetRequest,
  resetPassword,
  changePassword,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);

  const [recovery, setRecovery] = useState(() =>
    Boolean(new URLSearchParams(window.location.search).get('token'))
  );

  const refreshUser = useCallback(async () => {
    if (!hasToken()) {
      setUser(null);
      setSessionError(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    setSessionError(null);

    try {
      const current = await getMe();
      setUser(current);
      return current;
    } catch (error) {
      // A 401 response makes api.js remove the invalid token.
      if (!hasToken()) {
        setUser(null);
        setSessionError(null);
        return null;
      }

      // Keep the token when the server is unreachable or returns an error.
      setSessionError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;

    const onUnauthorized = () => {
      if (!alive) return;

      setUser(null);
      setSessionError(null);
      setRecovery(false);
    };

    window.addEventListener('nurafolio:unauthorized', onUnauthorized);

    if (!hasToken()) {
      setUser(null);
      setLoading(false);
    } else {
      getMe()
        .then((current) => {
          if (!alive) return;
          setUser(current);
          setSessionError(null);
        })
        .catch((error) => {
          if (!alive) return;

          // The API layer removed the token after a 401.
          if (!hasToken()) {
            setUser(null);
            setSessionError(null);
            return;
          }

          // Keep the session token for a later retry.
          setSessionError(error);
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }

    return () => {
      alive = false;
      window.removeEventListener('nurafolio:unauthorized', onUnauthorized);
    };
  }, []);

  const signUp = useCallback(async (details) => {
    const result = await register(details);
    setUser(null);
    setSessionError(null);
    setRecovery(false);
    return result;
  }, []);

  const signIn = useCallback(async (details) => {
    const nextUser = await login(details);
    setUser(nextUser);
    setSessionError(null);
    setRecovery(false);
    return nextUser;
  }, []);

  const signOut = useCallback(async () => {
    logout();
    setUser(null);
    setSessionError(null);
    setRecovery(false);
  }, []);

  const requestPasswordReset = useCallback(
    async (email) => requestResetRequest(email),
    []
  );

  const updatePassword = useCallback(async (password, tokenOrCurrentPassword) => {
    if (recovery) {
      await resetPassword(
        password,
        tokenOrCurrentPassword ||
          new URLSearchParams(window.location.search).get('token')
      );
      setRecovery(false);
      return;
    }

    return changePassword(password, tokenOrCurrentPassword);
  }, [recovery]);

  const resendVerification = useCallback(
    async (email) => resendVerificationRequest(email),
    []
  );

  const session = useMemo(
    () => user ? { user, access_token: 'managed-by-backend' } : null,
    [user]
  );

  const value = useMemo(() => ({
    configured: true,
    session,
    user,
    loading,
    recovery,
    sessionError,
    signUp,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    resendVerification,
    refreshUser,
  }), [
    session,
    user,
    loading,
    recovery,
    sessionError,
    signUp,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    resendVerification,
    refreshUser,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
