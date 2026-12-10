import type { ReactNode } from 'react';
import { ApiProvider } from '@/api/ApiContext';
import { AuthProvider } from '@/auth/AuthContext';

/** Auth first, because the API client reads the session token. The router goes outside this. */
export function AppProviders({ children, baseUrl }: { children: ReactNode; baseUrl?: string }) {
  return (
    <AuthProvider>
      <ApiProvider baseUrl={baseUrl}>{children}</ApiProvider>
    </AuthProvider>
  );
}
