/** Stub: behaviour comes in the green commit. */
import { createContext, useContext, type ReactNode } from 'react';
import type { Role } from '@/api/types';
import type { TokenStorage } from './tokenStorage';

export interface AuthState {
  token: string | null;
  userId: string | null;
  role: Role | null;
  isAuthenticated: boolean;
  /** Why the last session ended, so the login page can explain. */
  signOutReason: 'expired' | null;
  /** Returns false (and stays signed out) if the token cannot be read. */
  signIn(token: string): boolean;
  signOut(reason?: 'expired'): void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode; storage?: TokenStorage }) {
  const value: AuthState = {
    token: null,
    userId: null,
    role: null,
    isAuthenticated: false,
    signOutReason: null,
    signIn: () => false,
    signOut: () => {},
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext) as AuthState;
}
