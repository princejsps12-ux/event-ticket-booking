import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { makeEvent } from '../helpers/fixtures';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

function mockEvents(respond: Parameters<typeof http.get>[1]) {
  server.use(http.get(`${API}/api/events/search`, respond));
}

function renderDashboard() {
  return renderApp({ route: '/', token: makeSessionToken('USER') });
}

describe('EventsPage', () => {
  it('shows a loading state while the events load', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    mockEvents(async () => {
      await gate;
      return HttpResponse.json([makeEvent({ name: 'Rock Night' })]);
    });

    renderDashboard();

    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading events…');
    release();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.queryByText('Loading events…')).not.toBeInTheDocument();
  });

  it('shows each event as a card with name, venue, category, local time, price and seats', async () => {
    mockEvents(() =>
      HttpResponse.json([
        makeEvent({
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'CONCERT',
          dateTime: '2027-03-13T14:00:00.000Z',
          ticketPrice: '1234567.5',
          seatsAvailable: 12,
        }),
        makeEvent({ name: 'Dev Summit', category: 'CONFERENCE', seatsAvailable: 1 }),
        makeEvent({ name: 'Cup Final', category: 'SPORTS', seatsAvailable: 0 }),
        makeEvent({ name: 'Hamlet', category: 'THEATRE' }),
      ]),
    );

    renderDashboard();

    const cards = await screen.findAllByRole('article');
    expect(cards).toHaveLength(4);

    const rock = within(cards[0]!);
    expect(rock.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(rock.getByText('City Arena')).toBeInTheDocument();
    expect(rock.getByText('Concert')).toBeInTheDocument();
    expect(rock.getByText('Sat, 13 Mar · 7:30 PM IST')).toBeInTheDocument();
    expect(rock.getByText('₹12,34,567.50')).toBeInTheDocument();
    expect(rock.getByText('12 seats left')).toBeInTheDocument();

    expect(within(cards[1]!).getByText('Conference')).toBeInTheDocument();
    expect(within(cards[1]!).getByText('1 seat left')).toBeInTheDocument();
    expect(within(cards[2]!).getByText('Sports')).toBeInTheDocument();
    expect(within(cards[2]!).getByText('No seats left')).toBeInTheDocument();
    expect(within(cards[3]!).getByText('Theatre')).toBeInTheDocument();
  });

  it('keeps the order the server gave (soonest first)', async () => {
    mockEvents(() =>
      HttpResponse.json([makeEvent({ name: 'First' }), makeEvent({ name: 'Second' })]),
    );
    renderDashboard();
    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual(['First', 'Second']);
  });

  it('shows an empty state when there are no upcoming events', async () => {
    mockEvents(() => HttpResponse.json([]));
    renderDashboard();
    expect(await screen.findByText('No upcoming events yet.')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the error with a retry button, and retrying loads the events', async () => {
    let attempts = 0;
    mockEvents(() => {
      attempts += 1;
      if (attempts === 1) {
        return HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Something broke on our side' } },
          { status: 500 },
        );
      }
      return HttpResponse.json([makeEvent({ name: 'Rock Night' })]);
    });

    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something broke on our side');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('explains a network failure in plain words', async () => {
    mockEvents(() => HttpResponse.error());
    renderDashboard();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Can't reach the server. Check your connection and try again.",
    );
  });

  it('on an expired token goes to login and says why', async () => {
    mockEvents(() =>
      HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
        { status: 401 },
      ),
    );

    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your session expired. Please sign in again.',
    );
  });
});
