import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { cardFor, mockSearch, renderAdmin } from '../../helpers/admin';
import { makeEvent } from '../../helpers/fixtures';
import { API, renderApp } from '../../helpers/renderApp';
import { makeSessionToken } from '../../helpers/token';

const ADMINS_ONLY = 'Admins only: this action needs an admin account.';

const forbidden = () =>
  HttpResponse.json({ error: { code: 'FORBIDDEN', message: 'Forbidden' } }, { status: 403 });

describe('a 403 from the server (the role in the token is out of date)', () => {
  it('says admins only when creating an event', async () => {
    server.use(http.post(`${API}/api/events`, forbidden));
    renderApp({ route: '/admin/events/new', token: makeSessionToken('ADMIN') });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Code'), 'ROCK-1');
    await user.type(screen.getByLabelText('Name'), 'Rock Night');
    await user.type(screen.getByLabelText('Venue'), 'City Arena');
    await user.selectOptions(screen.getByLabelText('Category'), 'CONCERT');
    fireEvent.change(screen.getByLabelText('Date and time'), {
      target: { value: '2027-03-13T19:30' },
    });
    await user.type(screen.getByLabelText('Ticket price (₹)'), '49.99');
    await user.type(screen.getByLabelText('Seats'), '10');
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(ADMINS_ONLY);
  });

  it('says admins only when deleting an event, inside the dialog', async () => {
    const event = makeEvent({ name: 'Rock Night' });
    mockSearch([[event]]);
    server.use(http.delete(`${API}/api/events/${event.id}`, forbidden));
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(ADMINS_ONLY);
  });

  it('says admins only when adding seats, on that event', async () => {
    mockSearch([[makeEvent({ name: 'Rock Night' })]]);
    server.use(http.post(`${API}/api/events/:id/add-seats`, forbidden));
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.type(cardFor('Rock Night').getByLabelText('Seats to add'), '5');
    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Add seats' }));

    expect(await cardFor('Rock Night').findByRole('alert')).toHaveTextContent(ADMINS_ONLY);
  });
});
