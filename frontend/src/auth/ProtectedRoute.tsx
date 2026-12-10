/** Stub: behaviour comes in the green commit. */
import { Outlet } from 'react-router-dom';

/** Renders the nested routes only for a signed-in user. */
export function ProtectedRoute() {
  return <Outlet />;
}

/** The mirror image: login and register are for people who are not signed in. */
export function GuestRoute() {
  return <Outlet />;
}
