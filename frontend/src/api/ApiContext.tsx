import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { createApi, type Api } from './index';
import { createSlowRequestMonitor, type SlowRequestMonitor } from './slowRequestMonitor';

const ApiContext = createContext<Api | null>(null);
const SlowRequestMonitorContext = createContext<SlowRequestMonitor | null>(null);

/**
 * Builds the API with the current session's token. A rejected token (401) ends the session, and
 * the route guards then send the user to the login page: no page needs its own expiry handling.
 * The client is rebuilt when the token changes, so a new page never sends a stale token.
 */
export function ApiProvider({
  children,
  baseUrl,
  slowAfterMs,
}: {
  children: ReactNode;
  baseUrl?: string;
  /** How long a request may take before the "waking up" notice appears. Default 5 seconds. */
  slowAfterMs?: number;
}) {
  const { token, signOut } = useAuth();
  // One monitor for the whole session: rebuilding the api on a token change must not lose track
  // of a request that is still pending.
  const [monitor] = useState(() => createSlowRequestMonitor(slowAfterMs));

  const api = useMemo(
    () =>
      createApi({
        baseUrl: baseUrl ?? import.meta.env.VITE_API_URL,
        getToken: () => token,
        onUnauthorized: () => signOut('expired'),
        monitor,
      }),
    [baseUrl, token, signOut, monitor],
  );

  return (
    <SlowRequestMonitorContext.Provider value={monitor}>
      <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
    </SlowRequestMonitorContext.Provider>
  );
}

export function useApi(): Api {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside an ApiProvider');
  return api;
}

export function useSlowRequestMonitor(): SlowRequestMonitor {
  const monitor = useContext(SlowRequestMonitorContext);
  if (!monitor) throw new Error('useSlowRequestMonitor must be used inside an ApiProvider');
  return monitor;
}
