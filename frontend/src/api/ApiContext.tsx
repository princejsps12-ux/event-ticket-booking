/** Stub: behaviour comes in the green commit. */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createApi, type Api } from './index';

const ApiContext = createContext<Api | null>(null);

export function ApiProvider({ children, baseUrl }: { children: ReactNode; baseUrl?: string }) {
  const api = useMemo(
    () =>
      createApi({
        baseUrl: baseUrl ?? import.meta.env.VITE_API_URL,
        getToken: () => null,
        onUnauthorized: () => {},
      }),
    [baseUrl],
  );
  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi(): Api {
  return useContext(ApiContext) as Api;
}
