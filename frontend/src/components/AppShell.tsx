import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Button } from './ui/Button';
import { Logo } from './Logo';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-base font-bold underline-offset-8 ${isActive ? 'underline decoration-vermilion decoration-4' : 'hover:underline'}`;

/** The frame around every signed-in page: header, navigation, sign out, and the main landmark. */
export function AppShell() {
  const { role, signOut } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <header className="border-b-2 border-ink bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Logo tone="dark" />
          <nav aria-label="Main" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My bookings
            </NavLink>
            {role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass}>
                Manage events
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-3">
            {role === 'ADMIN' && (
              <span className="rounded-full bg-ink px-3 py-1 font-mono text-xs font-medium tracking-widest text-marigold uppercase">
                Admin
              </span>
            )}
            <Button variant="secondary" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
