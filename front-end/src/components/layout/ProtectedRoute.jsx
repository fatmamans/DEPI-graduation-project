import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageLoader } from '../common/Bits.jsx';
import SetupNotice from './SetupNotice.jsx';

export default function ProtectedRoute() {
  const { configured, user, loading } = useAuth();
  const loc = useLocation();
  if (!configured) return <SetupNotice />;
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return <Outlet />;
}
