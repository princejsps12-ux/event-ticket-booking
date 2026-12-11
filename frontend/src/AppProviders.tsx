import type { ReactNode } from 'react';
import { ApiProvider } from '@/api/ApiContext';
import { AuthProvider } from '@/auth/AuthContext';

/** Auth first, because the API client reads the session token. The router goes outside this. */
export function AppProviders({
  children,
  baseUrl,
  slowAfterMs,
}: {
  children: ReactNode;
  baseUrl?: string;
  slowAfterMs?: number;
}) {
  return (
    <AuthProvider>
      <ApiProvider baseUrl={baseUrl} slowAfterMs={slowAfterMs}>
        {children}
      </ApiProvider>
    </AuthProvider>
  );
}
