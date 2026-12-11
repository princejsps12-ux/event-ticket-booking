import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '@/App';
import { AppProviders } from '@/AppProviders';
import { TOKEN_STORAGE_KEY } from '@/auth/tokenStorage';

export const API = 'http://api.test';

/** The whole app, in memory, at `route`, optionally already signed in with `token`. */
export function renderApp({
  route = '/',
  token,
  slowAfterMs,
}: { route?: string; token?: string; slowAfterMs?: number } = {}) {
  localStorage.clear();
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders baseUrl={API} slowAfterMs={slowAfterMs}>
        <App />
      </AppProviders>
    </MemoryRouter>,
  );
}
