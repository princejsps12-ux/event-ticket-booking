import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { makeEvent } from '../../helpers/fixtures';
import { API, renderApp } from '../../helpers/renderApp';
import { makeSessionToken } from '../../helpers/token';

const event = makeEvent({
  id: 'e1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'CONCERT',
  dateTime: '2027-03-13T14:00:00.000Z',
  ticketPrice: '49.99',
  seatsAvailable: 12,
});

function renderEdit(id = 'e1') {
  server.use(http.get(`${API}/api/events/search`, () => HttpResponse.json([event])));
  renderApp({ route: `/admin/events/${id}/edit`, token: makeSessionToken('ADMIN') });
}

describe('Edit event page', () => {
  it('shows a loading state, then the form filled with the event', async () => {
    renderEdit();
    expect(screen.getByRole('status')).toHaveTextContent('Loading event…');

    expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Code')).toHaveValue('ROCK-1');
    expect(screen.getByLabelText('Name')).toHaveValue('Rock Night');
    expect(screen.getByLabelText('Venue')).toHaveValue('City Arena');
    expect(screen.getByLabelText('Category')).toHaveDisplayValue('Concert');
    expect(screen.getByLabelText('Date and time')).toHaveValue('2027-03-13T19:30');
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveValue('49.99');
  });

  it('has no seats field, because seats change only through add-seats', async () => {
    renderEdit();
    await screen.findByRole('heading', { name: 'Edit event' });
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
  });

  it('saves only the changed fields, then returns to the list with a confirmation', async () => {
    let body: unknown;
    server.use(
      http.put(`${API}/api/events/e1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...event, name: 'Rock Night II', ticketPrice: '59.00' });
      }),
    );
    renderEdit();
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Edit event' });

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Rock Night II');
    await user.clear(screen.getByLabelText('Ticket price (₹)'));
    await user.type(screen.getByLabelText('Ticket price (₹)'), '59');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
    expect(screen.getByText('Saved “Rock Night II”')).toHaveAttribute('role', 'status');
    expect(body).toEqual({ name: 'Rock Night II', ticketPrice: 59 });
  });

  it('sends the new start time as an instant', async () => {
    let body: unknown;
    server.use(
      http.put(`${API}/api/events/e1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(event);
      }),
    );
    renderEdit();
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Edit event' });

    fireEvent.change(screen.getByLabelText('Date and time'), {
      target: { value: '2027-03-14T20:00' },
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await screen.findByRole('heading', { name: 'Manage events' });
    expect(body).toEqual({ dateTime: '2027-03-14T14:30:00.000Z' });
  });

  it('asks for a change instead of sending an empty update', async () => {
    let requests = 0;
    server.use(
      http.put(`${API}/api/events/e1`, () => {
        requests += 1;
        return HttpResponse.json(event);
      }),
    );
    renderEdit();
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Edit event' });

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Change at least one field to save');
    expect(requests).toBe(0);
  });

  it('explains invalid values next to the field and sends nothing', async () => {
    let requests = 0;
    server.use(
      http.put(`${API}/api/events/e1`, () => {
        requests += 1;
        return HttpResponse.json(event);
      }),
    );
    renderEdit();
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Edit event' });

    await user.clear(screen.getByLabelText('Venue'));
    await user.clear(screen.getByLabelText('Ticket price (₹)'));
    await user.type(screen.getByLabelText('Ticket price (₹)'), '12.345');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByLabelText('Venue')).toHaveAccessibleDescription('Venue is required');
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription(
      'Price can have at most 2 decimal places',
    );
    expect(screen.getByLabelText('Venue')).toHaveFocus();
    expect(requests).toBe(0);
  });

  it('shows a server error such as a duplicate code and keeps the typed values', async () => {
    server.use(
      http.put(`${API}/api/events/e1`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_CODE_EXISTS',
              message: 'An event with code "JAZZ-1" already exists',
            },
          },
          { status: 409 },
        ),
      ),
    );
    renderEdit();
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Edit event' });

    await user.clear(screen.getByLabelText('Code'));
    await user.type(screen.getByLabelText('Code'), 'JAZZ-1');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An event with code "JAZZ-1" already exists',
    );
    expect(screen.getByLabelText('Code')).toHaveValue('JAZZ-1');
  });

  it('says so when the event is not in the upcoming list, with a way back', async () => {
    renderEdit('missing');
    expect(await screen.findByText('Event not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/admin');
  });

  it('shows the error and lets you try again when loading fails', async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/events/search`, () =>
        calls++ === 0
          ? HttpResponse.json(
              { error: { code: 'INTERNAL', message: 'The server is having trouble' } },
              { status: 500 },
            )
          : HttpResponse.json([event]),
      ),
    );
    renderApp({ route: '/admin/events/e1/edit', token: makeSessionToken('ADMIN') });
    const user = userEvent.setup();

    expect(await screen.findByRole('alert')).toHaveTextContent('The server is having trouble');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
  });
});
