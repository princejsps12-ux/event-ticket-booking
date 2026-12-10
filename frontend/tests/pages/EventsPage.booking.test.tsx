import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { EventDto } from '@/api/types';
import { server } from '../msw/server';
import { inDays, makeEvent } from '../helpers/fixtures';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

interface Backend {
  log: string[];
  bookings: unknown[];
}

/** The nth search answers with the nth list (the last list repeats); every booking is recorded. */
function mockBackend(
  lists: EventDto[][],
  book: (tickets: number, event: EventDto) => Response = (tickets, event) =>
    HttpResponse.json(
      {
        id: 'booking-1',
        eventId: event.id,
        tickets,
        unitPrice: event.ticketPrice,
        totalPrice: '149.97',
        status: 'CONFIRMED',
      },
      { status: 201 },
    ),
): Backend {
  const backend: Backend = { log: [], bookings: [] };
  let searches = 0;
  server.use(
    http.get(`${API}/api/events/search`, () => {
      backend.log.push('search');
      return HttpResponse.json(lists[Math.min(searches++, lists.length - 1)]);
    }),
    http.post(`${API}/api/events/:id/book`, async ({ request, params }) => {
      backend.log.push('book');
      const body = (await request.json()) as { tickets: number };
      backend.bookings.push({ eventId: params.id, ...body });
      const event = lists.flat().find((candidate) => candidate.id === params.id)!;
      return book(body.tickets, event);
    }),
  );
  return backend;
}

async function renderDashboard() {
  renderApp({ route: '/', token: makeSessionToken('USER') });
  await screen.findAllByRole('article');
}

const cardFor = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);

describe('booking on an event card', () => {
  it('offers a Book button that opens a ticket stepper starting at one, with the live total', async () => {
    mockBackend([[makeEvent({ name: 'Rock Night', ticketPrice: '49.99', seatsAvailable: 20 })]]);
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    expect(card.queryByLabelText('Tickets')).not.toBeInTheDocument();
    await user.click(card.getByRole('button', { name: 'Book tickets' }));

    expect(card.getByLabelText('Tickets')).toHaveValue(1);
    expect(card.getByRole('status')).toHaveTextContent('Total ₹49.99');

    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    expect(card.getByLabelText('Tickets')).toHaveValue(3);
    expect(card.getByRole('status')).toHaveTextContent('Total ₹149.97');

    await user.click(card.getByRole('button', { name: 'Remove one ticket' }));
    expect(card.getByRole('status')).toHaveTextContent('Total ₹99.98');
  });

  it('moves keyboard focus to the ticket count when the stepper opens', async () => {
    mockBackend([[makeEvent({ name: 'Rock Night' })]]);
    await renderDashboard();
    const card = cardFor('Rock Night');

    card.getByRole('button', { name: 'Book tickets' }).focus();
    await userEvent.keyboard('{Enter}');

    expect(card.getByLabelText('Tickets')).toHaveFocus();
  });

  it('never goes below 1 or above the seats left', async () => {
    mockBackend([[makeEvent({ name: 'Rock Night', seatsAvailable: 3 })]]);
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();
    await user.click(card.getByRole('button', { name: 'Book tickets' }));

    expect(card.getByRole('button', { name: 'Remove one ticket' })).toBeDisabled();

    const add = card.getByRole('button', { name: 'Add one ticket' });
    await user.click(add);
    await user.click(add);
    expect(card.getByLabelText('Tickets')).toHaveValue(3);
    expect(add).toBeDisabled();

    await user.clear(card.getByLabelText('Tickets'));
    await user.type(card.getByLabelText('Tickets'), '99');
    expect(card.getByLabelText('Tickets')).toHaveValue(3);

    await user.clear(card.getByLabelText('Tickets'));
    await user.type(card.getByLabelText('Tickets'), '0');
    expect(card.getByLabelText('Tickets')).toHaveValue(1);
  });

  it('caps a booking at 10 tickets and says so when more seats are left', async () => {
    mockBackend([
      [
        makeEvent({ name: 'Big Show', seatsAvailable: 250 }),
        makeEvent({ name: 'Small Show', seatsAvailable: 4 }),
      ],
    ]);
    await renderDashboard();
    const user = userEvent.setup();

    const big = cardFor('Big Show');
    await user.click(big.getByRole('button', { name: 'Book tickets' }));
    await user.clear(big.getByLabelText('Tickets'));
    await user.type(big.getByLabelText('Tickets'), '50');
    expect(big.getByLabelText('Tickets')).toHaveValue(10);
    expect(big.getByRole('button', { name: 'Add one ticket' })).toBeDisabled();
    expect(big.getByText('Max 10 per booking')).toBeInTheDocument();

    const small = cardFor('Small Show');
    await user.click(small.getByRole('button', { name: 'Book tickets' }));
    expect(small.queryByText(/per booking/i)).not.toBeInTheDocument();
  });

  it('books the chosen count, stamps the ticket, links to My bookings and refreshes the seats', async () => {
    const before = makeEvent({ name: 'Rock Night', ticketPrice: '49.99', seatsAvailable: 12 });
    const backend = mockBackend([[before], [{ ...before, seatsAvailable: 9 }]]);
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    expect(card.getByText('12 seats left')).toBeInTheDocument();
    await user.click(card.getByRole('button', { name: 'Book tickets' }));
    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    await user.click(card.getByRole('button', { name: 'Confirm booking' }));

    const stamp = await card.findByRole('group', { name: 'Booking confirmed' });
    expect(within(stamp).getByText('ADMIT 3')).toBeInTheDocument();
    expect(within(stamp).getByText('₹149.97')).toBeInTheDocument();
    expect(within(stamp).getByRole('link', { name: 'View my bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    expect(stamp).toHaveFocus();

    expect(await card.findByText('9 seats left')).toBeInTheDocument();
    expect(backend.bookings).toEqual([{ eventId: before.id, tickets: 3 }]);
    expect(backend.log).toEqual(['search', 'book', 'search']);
    expect(card.queryByLabelText('Tickets')).not.toBeInTheDocument();
  });

  it('shows Booking… and cannot be confirmed twice while the request is out', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const event = makeEvent({ name: 'Rock Night' });
    const backend = mockBackend([[event]]);
    server.use(
      http.post(`${API}/api/events/:id/book`, async () => {
        backend.log.push('book');
        await gate;
        return HttpResponse.json({ id: 'b1', tickets: 1, totalPrice: '49.99' }, { status: 201 });
      }),
    );
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    await user.click(card.getByRole('button', { name: 'Book tickets' }));
    await user.click(card.getByRole('button', { name: 'Confirm booking' }));

    expect(await card.findByRole('button', { name: 'Booking…' })).toBeDisabled();
    expect(backend.log.filter((entry) => entry === 'book')).toHaveLength(1);
    release();
    expect(await card.findByRole('group', { name: 'Booking confirmed' })).toBeInTheDocument();
  });

  it("shows the server's error when someone took the last seats, and refreshes the seats", async () => {
    const before = makeEvent({ name: 'Rock Night', ticketPrice: '49.99', seatsAvailable: 5 });
    mockBackend([[before], [{ ...before, seatsAvailable: 1 }]], () =>
      HttpResponse.json(
        { error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 1 seat left' } },
        { status: 400 },
      ),
    );
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    await user.click(card.getByRole('button', { name: 'Book tickets' }));
    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    await user.click(card.getByRole('button', { name: 'Add one ticket' }));
    await user.click(card.getByRole('button', { name: 'Confirm booking' }));

    expect(await card.findByRole('alert')).toHaveTextContent('Only 1 seat left');
    expect(await card.findByText('1 seat left')).toBeInTheDocument();
    // Still open, and the count has been pulled down to what is really left.
    expect(card.getByLabelText('Tickets')).toHaveValue(1);
    expect(card.getByRole('status')).toHaveTextContent('Total ₹49.99');
    expect(card.getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
  });

  it('closes the stepper on Cancel without booking anything', async () => {
    const backend = mockBackend([[makeEvent({ name: 'Rock Night' })]]);
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    await user.click(card.getByRole('button', { name: 'Book tickets' }));
    await user.click(card.getByRole('button', { name: 'Cancel' }));

    expect(card.queryByLabelText('Tickets')).not.toBeInTheDocument();
    expect(card.getByRole('button', { name: 'Book tickets' })).toHaveFocus();
    expect(backend.bookings).toEqual([]);
  });

  it('disables Book with a visible reason when the event is sold out', async () => {
    mockBackend([[makeEvent({ name: 'Cup Final', seatsAvailable: 0 })]]);
    await renderDashboard();
    const card = cardFor('Cup Final');

    const button = card.getByRole('button', { name: 'Book tickets' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Sold out');
    expect(card.getByText('Sold out')).toBeVisible();
  });

  it('disables Book with a visible reason when the event has already started', async () => {
    mockBackend([[makeEvent({ name: 'Old Gig', seatsAvailable: 5, dateTime: inDays(-1) })]]);
    await renderDashboard();
    const card = cardFor('Old Gig');

    const button = card.getByRole('button', { name: 'Book tickets' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Already started');
    expect(card.getByText('Already started')).toBeVisible();
  });

  it('shows "Already started" rather than "Sold out" when both are true', async () => {
    mockBackend([[makeEvent({ name: 'Old Gig', seatsAvailable: 0, dateTime: inDays(-1) })]]);
    await renderDashboard();
    expect(
      cardFor('Old Gig').getByRole('button', { name: 'Book tickets' }),
    ).toHaveAccessibleDescription('Already started');
  });

  it('turns an open event into "Sold out" if the last seats go while the stepper is open', async () => {
    const before = makeEvent({ name: 'Rock Night', seatsAvailable: 2 });
    mockBackend([[before], [{ ...before, seatsAvailable: 0 }]], () =>
      HttpResponse.json(
        { error: { code: 'NOT_ENOUGH_SEATS', message: 'No seats left' } },
        { status: 400 },
      ),
    );
    await renderDashboard();
    const card = cardFor('Rock Night');
    const user = userEvent.setup();

    await user.click(card.getByRole('button', { name: 'Book tickets' }));
    await user.click(card.getByRole('button', { name: 'Confirm booking' }));

    expect(await card.findByText('Sold out')).toBeVisible();
    expect(card.getByRole('alert')).toHaveTextContent('No seats left');
    expect(card.getByRole('button', { name: 'Book tickets' })).toBeDisabled();
    expect(card.queryByLabelText('Tickets')).not.toBeInTheDocument();
  });
});
