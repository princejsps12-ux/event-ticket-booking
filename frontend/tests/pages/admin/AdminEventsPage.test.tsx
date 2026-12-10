import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { makeEvent } from '../../helpers/fixtures';
import { API, renderApp } from '../../helpers/renderApp';
import { makeSessionToken } from '../../helpers/token';

function renderAdmin() {
  renderApp({ route: '/admin', token: makeSessionToken('ADMIN') });
}

const cardFor = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);

describe('Manage events page', () => {
  it('shows a loading state, then every upcoming event with its admin details', async () => {
    server.use(
      http.get(`${API}/api/events/search`, () =>
        HttpResponse.json([
          makeEvent({
            code: 'ROCK-1',
            name: 'Rock Night',
            venue: 'City Arena',
            dateTime: '2027-03-13T14:00:00.000Z',
            ticketPrice: '49.99',
            seatsAvailable: 12,
          }),
          makeEvent({ code: 'JAZZ-1', name: 'Jazz Night' }),
        ]),
      ),
    );
    renderAdmin();

    expect(screen.getByRole('status')).toHaveTextContent('Loading events…');
    await screen.findByRole('heading', { name: 'Rock Night' });

    const rock = cardFor('Rock Night');
    expect(rock.getByText('ROCK-1')).toBeInTheDocument();
    expect(rock.getByText('City Arena')).toBeInTheDocument();
    expect(rock.getByText('Sat, 13 Mar · 7:30 PM IST')).toBeInTheDocument();
    expect(rock.getByText('₹49.99')).toBeInTheDocument();
    expect(rock.getByText('12 seats left')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
  });

  it("links to the create form and to each event's edit form", async () => {
    const event = makeEvent({ name: 'Rock Night' });
    server.use(http.get(`${API}/api/events/search`, () => HttpResponse.json([event])));
    renderAdmin();
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(screen.getByRole('link', { name: 'Create event' })).toHaveAttribute(
      'href',
      '/admin/events/new',
    );
    expect(cardFor('Rock Night').getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      `/admin/events/${event.id}/edit`,
    );
  });

  it('invites you to create the first event when there are none', async () => {
    server.use(http.get(`${API}/api/events/search`, () => HttpResponse.json([])));
    renderAdmin();

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Create event' }).length).toBeGreaterThan(0);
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
          : HttpResponse.json([makeEvent({ name: 'Rock Night' })]),
      ),
    );
    renderAdmin();
    const user = userEvent.setup();

    expect(await screen.findByRole('alert')).toHaveTextContent('The server is having trouble');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
  });
});
