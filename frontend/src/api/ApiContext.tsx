import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { createApi, type Api } from './index';

const ApiContext = createContext<Api | null>(null);

/**
 * Builds the API with the current session's token. A rejected token (401) ends the session, and
 * the route guards then send the user to the login page: no page needs its own expiry handling.
 * The client is rebuilt when the token changes, so a new page never sends a stale token.
 */
export function ApiProvider({
  children,
  baseUrl,
}: {
  children: ReactNode;
  baseUrl?: string;
  /** How long a request may take before the "waking up" notice appears. Default 5 seconds. */
  slowAfterMs?: number;
}) {
  const { token, signOut } = useAuth();

  const api = useMemo(
    () =>
      createApi({
        baseUrl: baseUrl ?? import.meta.env.VITE_API_URL,
        getToken: () => token,
        onUnauthorized: () => signOut('expired'),
      }),
    [baseUrl, token, signOut],
  );

  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi(): Api {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside an ApiProvider');
  return api;
}
