import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

beforeEach(() => {
  server.use(
    http.get(`${API}/api/events/search`, () => HttpResponse.json([])),
    http.get(`${API}/api/bookings/me`, () => HttpResponse.json([])),
  );
});

describe('admin routes', () => {
  it.each(['/admin', '/admin/events/new', '/admin/events/e1/edit'])(
    'send an ordinary user from %s back to the events page',
    async (route) => {
      renderApp({ route, token: makeSessionToken('USER') });
      expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    },
  );

  it('send a signed-out visitor to the login page', () => {
    renderApp({ route: '/admin' });
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('open for an admin', async () => {
    renderApp({ route: '/admin', token: makeSessionToken('ADMIN') });
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });
});

describe('navigation', () => {
  it('links an admin to the admin area', async () => {
    renderApp({ route: '/', token: makeSessionToken('ADMIN') });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Manage events' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });

  it('hides the admin link from an ordinary user', async () => {
    renderApp({ route: '/', token: makeSessionToken('USER') });
    await screen.findByRole('heading', { name: 'Upcoming events' });
    expect(screen.queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
  });
});
