import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { makeEvent } from '../../helpers/fixtures';
import { API, renderApp } from '../../helpers/renderApp';
import { makeSessionToken } from '../../helpers/token';

function renderCreate() {
  renderApp({ route: '/admin/events/new', token: makeSessionToken('ADMIN') });
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Code'), 'rock-1');
  await user.type(screen.getByLabelText('Name'), 'Rock Night');
  await user.type(screen.getByLabelText('Venue'), 'City Arena');
  await user.selectOptions(screen.getByLabelText('Category'), 'CONCERT');
  fireEvent.change(screen.getByLabelText('Date and time'), {
    target: { value: '2027-03-13T19:30' },
  });
  await user.type(screen.getByLabelText('Ticket price (₹)'), '49.99');
  await user.type(screen.getByLabelText('Seats'), '120');
}

describe('Create event page', () => {
  it('is a form with a labelled field for everything an event has', () => {
    renderCreate();
    expect(screen.getByRole('heading', { name: 'Create event' })).toBeInTheDocument();
    for (const label of ['Code', 'Name', 'Venue', 'Date and time', 'Ticket price (₹)', 'Seats']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.getByLabelText('Category')).toHaveDisplayValue('Choose a category');
    expect(screen.getByRole('button', { name: 'Create event' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/admin');
  });

  it('explains every problem next to its field, sends nothing and focuses the first one', async () => {
    let requests = 0;
    server.use(
      http.post(`${API}/api/events`, () => {
        requests += 1;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    renderCreate();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Ticket price (₹)'), '0');
    await user.type(screen.getByLabelText('Seats'), '-4');
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByLabelText('Code')).toHaveAccessibleDescription('Code is required');
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Name is required');
    expect(screen.getByLabelText('Venue')).toHaveAccessibleDescription('Venue is required');
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category');
    expect(screen.getByLabelText('Date and time')).toHaveAccessibleDescription(
      'Date and time are required',
    );
    expect(screen.getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription(
      'Price must be greater than 0',
    );
    expect(screen.getByLabelText('Seats')).toHaveAccessibleDescription('Seats must be 0 or more');
    expect(screen.getByLabelText('Code')).toHaveFocus();
    expect(requests).toBe(0);
  });

  it('creates the event and returns to the list with a confirmation', async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/api/events`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeEvent({ code: 'ROCK-1', name: 'Rock Night' }), {
          status: 201,
        });
      }),
      http.get(`${API}/api/events/search`, () =>
        HttpResponse.json([makeEvent({ code: 'ROCK-1', name: 'Rock Night' })]),
      ),
    );
    renderCreate();
    const user = userEvent.setup();

    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
    // The list is still loading, so there are two status messages: find ours by its text.
    expect(screen.getByText('Created “Rock Night”')).toHaveAttribute('role', 'status');
    expect(body).toEqual({
      code: 'rock-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'CONCERT',
      dateTime: '2027-03-13T14:00:00.000Z',
      ticketPrice: 49.99,
      seatsAvailable: 120,
    });
  });

  it("shows the server's duplicate-code error and keeps what was typed", async () => {
    server.use(
      http.post(`${API}/api/events`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_CODE_EXISTS',
              message: 'An event with code "ROCK-1" already exists',
            },
          },
          { status: 409 },
        ),
      ),
    );
    renderCreate();
    const user = userEvent.setup();

    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An event with code "ROCK-1" already exists',
    );
    expect(screen.getByRole('heading', { name: 'Create event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Code')).toHaveValue('rock-1');
    expect(screen.getByLabelText('Name')).toHaveValue('Rock Night');
    expect(screen.getByRole('button', { name: 'Create event' })).toBeEnabled();
  });

  it('cannot be submitted twice while the request is on its way', async () => {
    let requests = 0;
    server.use(
      http.post(`${API}/api/events`, async () => {
        requests += 1;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return HttpResponse.json(makeEvent(), { status: 201 });
      }),
      http.get(`${API}/api/events/search`, () => HttpResponse.json([])),
    );
    renderCreate();
    const user = userEvent.setup();

    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
    await screen.findByRole('heading', { name: 'Manage events' });
    expect(requests).toBe(1);
  });
});
