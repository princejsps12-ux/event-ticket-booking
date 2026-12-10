import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { TOKEN_STORAGE_KEY } from '@/auth/tokenStorage';
import { server } from '../msw/server';
import { makeSessionToken } from '../helpers/token';
import { API, renderApp } from '../helpers/renderApp';

function mockLogin(respond: Parameters<typeof http.post>[1]) {
  const calls: unknown[] = [];
  server.use(
    http.post(`${API}/api/auth/login`, async (info) => {
      calls.push(await info.request.clone().json());
      return respond(info);
    }),
  );
  return calls;
}

const okLogin = () => HttpResponse.json({ token: makeSessionToken('USER') });

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  it('has labelled fields and a way to register', () => {
    renderApp({ route: '/login' });
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('shows validation messages and sends nothing when the form is empty', async () => {
    const calls = mockLogin(okLogin);
    renderApp({ route: '/login' });

    await fillAndSubmit('', '');

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email is required');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password is required');
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(calls).toHaveLength(0);
  });

  it('rejects an email that is not an email without calling the server', async () => {
    const calls = mockLogin(okLogin);
    renderApp({ route: '/login' });

    await fillAndSubmit('ada@', 'secret123');

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter a valid email address',
    );
    expect(calls).toHaveLength(0);
  });

  it('signs in with the normalised email and lands on the events dashboard', async () => {
    const calls = mockLogin(okLogin);
    renderApp({ route: '/login' });

    await fillAndSubmit('  Ada@Example.com ', 'secret123');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(calls).toEqual([{ email: 'ada@example.com', password: 'secret123' }]);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).not.toBeNull();
  });

  it('returns to the page the user was trying to open', async () => {
    mockLogin(okLogin);
    renderApp({ route: '/bookings' });

    await fillAndSubmit('ada@example.com', 'secret123');

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
  });

  it("shows the server's message when the credentials are wrong", async () => {
    mockLogin(() =>
      HttpResponse.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
        { status: 401 },
      ),
    );
    renderApp({ route: '/login' });

    await fillAndSubmit('ada@example.com', 'wrongpass');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('says so when the server cannot be reached', async () => {
    mockLogin(() => HttpResponse.error());
    renderApp({ route: '/login' });

    await fillAndSubmit('ada@example.com', 'secret123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Can't reach the server. Check your connection and try again.",
    );
  });

  it('shows an error if the server hands back a token the app cannot read', async () => {
    mockLogin(() => HttpResponse.json({ token: 'garbage' }));
    renderApp({ route: '/login' });

    await fillAndSubmit('ada@example.com', 'secret123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't start your session. Please try again.",
    );
  });

  it('disables the button while signing in, so it cannot be submitted twice', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    mockLogin(async () => {
      await gate;
      return okLogin();
    });
    renderApp({ route: '/login' });

    await fillAndSubmit('ada@example.com', 'secret123');

    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled();
    release();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument(),
    );
  });
});
