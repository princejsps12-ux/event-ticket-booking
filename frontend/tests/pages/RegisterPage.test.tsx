import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { API, renderApp } from '../helpers/renderApp';

function mockRegister(respond: Parameters<typeof http.post>[1]) {
  const calls: unknown[] = [];
  server.use(
    http.post(`${API}/api/auth/register`, async (info) => {
      calls.push(await info.request.clone().json());
      return respond(info);
    }),
  );
  return calls;
}

const created = () =>
  HttpResponse.json(
    { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'USER', createdAt: '2027-01-01' },
    { status: 201 },
  );

async function fillAndSubmit(values: { name?: string; email?: string; password?: string }) {
  const user = userEvent.setup();
  if (values.name) await user.type(screen.getByLabelText('Name'), values.name);
  if (values.email) await user.type(screen.getByLabelText('Email'), values.email);
  if (values.password) await user.type(screen.getByLabelText('Password'), values.password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('has labelled fields and a way back to sign in', () => {
    renderApp({ route: '/register' });
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });

  it('shows every validation message at once and sends nothing', async () => {
    const calls = mockRegister(created);
    renderApp({ route: '/register' });

    await fillAndSubmit({});

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Name is required');
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email is required');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password is required');
    expect(calls).toHaveLength(0);
  });

  it('enforces the 8-character password minimum like the backend', async () => {
    const calls = mockRegister(created);
    renderApp({ route: '/register' });

    await fillAndSubmit({ name: 'Ada', email: 'ada@example.com', password: '1234567' });

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Password must be at least 8 characters',
    );
    expect(calls).toHaveLength(0);
  });

  it('creates the account, then sends the user to sign in with a confirmation', async () => {
    const calls = mockRegister(created);
    renderApp({ route: '/register' });

    await fillAndSubmit({ name: ' Ada ', email: 'Ada@Example.com', password: 'secret123' });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Account created. Sign in to continue.');
    expect(calls).toEqual([{ name: 'Ada', email: 'ada@example.com', password: 'secret123' }]);
  });

  it("shows the server's message, for example when the email is taken", async () => {
    mockRegister(() =>
      HttpResponse.json(
        { error: { code: 'EMAIL_TAKEN', message: 'Email is already registered' } },
        { status: 409 },
      ),
    );
    renderApp({ route: '/register' });

    await fillAndSubmit({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
  });

  it('disables the button while the account is being created', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    mockRegister(async () => {
      await gate;
      return created();
    });
    renderApp({ route: '/register' });

    await fillAndSubmit({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });

    expect(await screen.findByRole('button', { name: 'Creating account…' })).toBeDisabled();
    release();
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});
