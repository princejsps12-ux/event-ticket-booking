import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

/** Renders the nested routes only for a signed-in user; others go to login and come back. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/**
 * The mirror image: login and register are for people who are not signed in. Once signed in
 * (including the moment the login form succeeds) they continue to where they were headed.
 */
export function GuestRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (isAuthenticated) {
    const from = (location.state as { from?: { pathname: string } } | null)?.from;
    return <Navigate to={from?.pathname ?? '/'} replace />;
  }
  return <Outlet />;
}

/**
 * Admin pages are for admins. The role comes from the token and only decides what the UI shows
 * (the server refuses every admin request from anyone else), so an ordinary user who types an
 * admin address is simply sent home instead of being shown a page that cannot work for them.
 */
export function AdminRoute() {
  const { role } = useAuth();
  if (role !== 'ADMIN') return <Navigate to="/" replace />;
  return <Outlet />;
}
