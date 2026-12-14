
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageLoader, ErrorState } from '../common/Bits.jsx';
import SetupNotice from './SetupNotice.jsx';

export default function ProtectedRoute() {
  const {
    configured,
    user,
    loading,
    sessionError,
    refreshUser,
  } = useAuth();

  const loc = useLocation();

  const handleRetry = () => {
    refreshUser().catch(() => {
      // The error is stored in AuthContext and displayed below.
    });
  };

  if (!configured) return <SetupNotice />;

  if (loading) return <PageLoader />;

  if (!user && sessionError) {
    return (
      <div className="nf-center-screen">
        <div style={{ width: 'min(100% - 32px, 480px)' }}>
          <ErrorState
            error={{
              message:
                'Unable to verify your session. Check your connection and try again.',
            }}
            onRetry={handleRetry}
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: loc.pathname + loc.search }}
      />
    );
  }

  return <Outlet />;
}
