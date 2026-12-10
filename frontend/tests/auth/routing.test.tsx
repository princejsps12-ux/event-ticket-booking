import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ApiProvider, useApi } from '@/api/ApiContext';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { GuestRoute, ProtectedRoute } from '@/auth/ProtectedRoute';
import { TOKEN_STORAGE_KEY } from '@/auth/tokenStorage';
import { server } from '../msw/server';
import { makeSessionToken } from '../helpers/token';

const BASE = 'http://api.test';

function LoginProbe() {
  const { signOutReason } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
  return (
    <div>
      <p>Login page</p>
      <p>from: {from ?? 'nowhere'}</p>
      <p>reason: {signOutReason ?? 'none'}</p>
    </div>
  );
}

function Secret() {
  const api = useApi();
  return (
    <div>
      <p>Secret page</p>
      <button onClick={() => api.events.search().catch(() => undefined)}>Load events</button>
    </div>
  );
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ApiProvider baseUrl={BASE}>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginProbe />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Secret />} />
              <Route path="/bookings" element={<p>Bookings page</p>} />
            </Route>
          </Routes>
        </ApiProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

describe('ProtectedRoute', () => {
  it('sends a signed-out visitor to the login page, remembering where they were going', () => {
    renderAt('/bookings');
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.getByText('from: /bookings')).toBeInTheDocument();
    expect(screen.queryByText('Bookings page')).not.toBeInTheDocument();
  });

  it('shows the page to a signed-in user', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    renderAt('/bookings');
    expect(screen.getByText('Bookings page')).toBeInTheDocument();
  });
});

describe('GuestRoute', () => {
  it('sends a signed-in user away from the login page', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    renderAt('/login');
    expect(screen.getByText('Secret page')).toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });
});

describe('ApiProvider', () => {
  it('sends the signed-in user’s token with API requests', async () => {
    const token = makeSessionToken('USER');
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    let seen: string | null = null;
    server.use(
      http.get(`${BASE}/api/events/search`, ({ request }) => {
        seen = request.headers.get('authorization');
        return HttpResponse.json([]);
      }),
    );

    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Load events' }));

    await waitFor(() => expect(seen).toBe(`Bearer ${token}`));
  });

  it('on a 401 (expired token) signs out and redirects to login with the reason', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    server.use(
      http.get(`${BASE}/api/events/search`, () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
          { status: 401 },
        ),
      ),
    );

    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Load events' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.getByText('reason: expired')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });
});
