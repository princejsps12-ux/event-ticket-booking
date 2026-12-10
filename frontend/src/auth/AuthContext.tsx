import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Role } from '@/api/types';
import { decodeToken, isExpired } from './jwt';
import { browserTokenStorage, type TokenStorage } from './tokenStorage';

export interface AuthState {
  token: string | null;
  userId: string | null;
  role: Role | null;
  isAuthenticated: boolean;
  /** Why the last session ended, so the login page can explain. */
  signOutReason: 'expired' | null;
  /** Returns false (and changes nothing) if the token cannot be read or is already expired. */
  signIn(token: string): boolean;
  signOut(reason?: 'expired'): void;
}

interface Session {
  token: string;
  userId: string;
  role: Role;
}

/** A session from a token, or null if it is unreadable or already expired. */
function sessionFromToken(token: string): Session | null {
  const claims = decodeToken(token);
  if (!claims || isExpired(claims, Date.now())) return null;
  return { token, userId: claims.userId, role: claims.role };
}

function restoreSession(storage: TokenStorage): Session | null {
  const stored = storage.get();
  if (stored === null) return null;
  const session = sessionFromToken(stored);
  // A token that can no longer be used has no business staying in storage.
  if (!session) storage.clear();
  return session;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({
  children,
  storage = browserTokenStorage,
}: {
  children: ReactNode;
  storage?: TokenStorage;
}) {
  const [session, setSession] = useState<Session | null>(() => restoreSession(storage));
  const [signOutReason, setSignOutReason] = useState<'expired' | null>(null);

  const signIn = useCallback(
    (token: string) => {
      const next = sessionFromToken(token);
      if (!next) return false;
      storage.set(token);
      setSession(next);
      setSignOutReason(null);
      return true;
    },
    [storage],
  );

  const signOut = useCallback(
    (reason?: 'expired') => {
      storage.clear();
      setSession(null);
      setSignOutReason(reason ?? null);
    },
    [storage],
  );

  const value = useMemo<AuthState>(
    () => ({
      token: session?.token ?? null,
      userId: session?.userId ?? null,
      role: session?.role ?? null,
      isAuthenticated: session !== null,
      signOutReason,
      signIn,
      signOut,
    }),
    [session, signOutReason, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}
