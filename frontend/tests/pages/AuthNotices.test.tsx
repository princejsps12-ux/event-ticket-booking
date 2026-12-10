import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { API, renderApp } from '../helpers/renderApp';

describe('auth page notices', () => {
  it('drops the "Account created" notice once a sign-in attempt fails, so one message is left', async () => {
    server.use(
      http.post(`${API}/api/auth/register`, () =>
        HttpResponse.json(
          { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'USER', createdAt: 'x' },
          { status: 201 },
        ),
      ),
      http.post(`${API}/api/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );
    renderApp({ route: '/register' });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Name'), 'Ada');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Account created');

    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the password rule as a hint, and does not repeat it once it is the error', async () => {
    renderApp({ route: '/register' });
    const user = userEvent.setup();
    expect(screen.getAllByText('At least 8 characters.')).toHaveLength(1);

    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Password must be at least 8 characters',
    );
    expect(screen.queryByText('At least 8 characters.')).not.toBeInTheDocument();
  });
});
