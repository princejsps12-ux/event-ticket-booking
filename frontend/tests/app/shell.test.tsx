import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TOKEN_STORAGE_KEY } from '@/auth/tokenStorage';
import { makeSessionToken } from '../helpers/token';
import { renderApp } from '../helpers/renderApp';

describe('AppShell', () => {
  it('gives signed-in pages a header with navigation and a sign-out button', () => {
    renderApp({ route: '/bookings', token: makeSessionToken('USER') });

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Box Office')).toBeInTheDocument();
    expect(within(header).getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(within(header).getByRole('link', { name: 'My bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    expect(within(header).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'My bookings' }),
    );
  });

  it('marks the current page in the navigation', () => {
    renderApp({ route: '/bookings', token: makeSessionToken('USER') });
    expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Events' })).not.toHaveAttribute('aria-current');
  });

  it('shows who is signed in as an admin, but not for ordinary users', () => {
    const { unmount } = renderApp({ route: '/bookings', token: makeSessionToken('ADMIN') });
    expect(screen.getByText('Admin')).toBeInTheDocument();
    unmount();

    renderApp({ route: '/bookings', token: makeSessionToken('USER') });
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });

  it('signs out: back to the login page, session gone, no "expired" notice', async () => {
    renderApp({ route: '/bookings', token: makeSessionToken('USER') });

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('offers a skip link as the first stop for keyboard users', async () => {
    renderApp({ route: '/bookings', token: makeSessionToken('USER') });

    await userEvent.tab();

    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });
});
