import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { BookingWithEventDto } from '@/api/types';
import { server } from '../msw/server';
import { inDays, makeBooking } from '../helpers/fixtures';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

/** The nth GET answers with the nth list (the last repeats). Cancels are recorded by id. */
function mockBackend(
  lists: BookingWithEventDto[][],
  cancel: (id: string) => Response = (id) =>
    HttpResponse.json({
      ...lists.flat().find((booking) => booking.id === id),
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    }),
) {
  const backend = { reads: 0, cancelled: [] as string[] };
  server.use(
    http.get(`${API}/api/bookings/me`, () =>
      HttpResponse.json(lists[Math.min(backend.reads++, lists.length - 1)]),
    ),
    http.post(`${API}/api/bookings/:id/cancel`, ({ params }) => {
      backend.cancelled.push(String(params.id));
      return cancel(String(params.id));
    }),
  );
  return backend;
}

async function renderBookings() {
  renderApp({ route: '/bookings', token: makeSessionToken('USER') });
}

const ticketFor = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);

describe('My bookings page', () => {
  it('shows a loading state, then a ticket per booking in the order the server sends', async () => {
    mockBackend([
      [
        makeBooking({ event: { name: 'Newest Show' } }),
        makeBooking({ event: { name: 'Older Show' } }),
      ],
    ]);
    await renderBookings();

    expect(screen.getByRole('status')).toHaveTextContent('Loading your bookings…');
    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Newest Show', 'Older Show']);
    expect(screen.queryByText('Loading your bookings…')).not.toBeInTheDocument();
  });

  it('shows the event, venue, local time with zone, tickets, total, booked time and status', async () => {
    mockBackend([
      [
        makeBooking({
          tickets: 3,
          totalPrice: '149.97',
          bookedAt: '2027-03-01T05:30:00.000Z',
          event: {
            name: 'Rock Night',
            venue: 'City Arena',
            dateTime: '2027-03-13T14:00:00.000Z',
          },
        }),
      ],
    ]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });

    const ticket = ticketFor('Rock Night');
    expect(ticket.getByText('City Arena')).toBeInTheDocument();
    expect(ticket.getByText('Sat, 13 Mar · 7:30 PM IST')).toBeInTheDocument();
    expect(ticket.getByText('3 tickets')).toBeInTheDocument();
    expect(ticket.getByText('₹149.97')).toBeInTheDocument();
    expect(ticket.getByText('Booked Mon, 1 Mar · 11:00 AM IST')).toBeInTheDocument();
    expect(ticket.getByText('Confirmed')).toBeInTheDocument();
  });

  it('says "1 ticket" in the singular', async () => {
    mockBackend([[makeBooking({ tickets: 1, event: { name: 'Solo' } })]]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Solo' });
    expect(ticketFor('Solo').getByText('1 ticket')).toBeInTheDocument();
  });

  it('offers Cancel only on a confirmed booking for an event that has not started', async () => {
    mockBackend([
      [
        makeBooking({ event: { name: 'Open' } }),
        makeBooking({
          status: 'CANCELLED',
          cancelledAt: inDays(-1),
          event: { name: 'Gone' },
        }),
        makeBooking({ event: { name: 'Over', dateTime: '2020-01-01T10:00:00.000Z' } }),
      ],
    ]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Open' });

    expect(ticketFor('Open').getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

    const gone = ticketFor('Gone');
    expect(gone.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(gone.getByText('Cancelled')).toBeInTheDocument();
    expect(gone.getByText('Already cancelled')).toBeInTheDocument();

    const over = ticketFor('Over');
    expect(over.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(over.getByText('Event already started')).toBeInTheDocument();
  });

  it('asks for confirmation first and sends nothing until it is given', async () => {
    const backend = mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));

    const dialog = screen.getByRole('dialog', { name: 'Cancel your booking?' });
    expect(dialog).toHaveTextContent('Rock Night');
    expect(backend.cancelled).toEqual([]);

    await user.click(within(dialog).getByRole('button', { name: 'Keep booking' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(backend.cancelled).toEqual([]);
    expect(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' })).toHaveFocus();
  });

  it('closes the dialog on Escape without cancelling', async () => {
    const backend = mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(backend.cancelled).toEqual([]);
  });

  it('cancels the right booking once confirmed and updates the ticket without a reload', async () => {
    const first = makeBooking({ event: { name: 'Rock Night' } });
    const second = makeBooking({ event: { name: 'Jazz Night' } });
    const backend = mockBackend([[first, second]]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Jazz Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Jazz Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(backend.cancelled).toEqual([second.id]);
    const jazz = ticketFor('Jazz Night');
    expect(jazz.getByText('Cancelled')).toBeInTheDocument();
    expect(jazz.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(jazz.getByText('Already cancelled')).toBeInTheDocument();
    expect(ticketFor('Rock Night').getByText('Confirmed')).toBeInTheDocument();
    expect(backend.reads).toBe(1);
  });

  it('moves focus to the updated ticket, because the button that opened the dialog is gone', async () => {
    mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]]);
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Rock Night' }).closest('article')).toHaveFocus(),
    );
  });

  it('shows the server error inside the dialog and refreshes the list when cancelling fails', async () => {
    const booking = makeBooking({ event: { name: 'Rock Night' } });
    const backend = mockBackend(
      [[booking], [{ ...booking, status: 'CANCELLED', cancelledAt: inDays(0) }]],
      () =>
        HttpResponse.json(
          { error: { code: 'BOOKING_ALREADY_CANCELLED', message: 'Booking already cancelled' } },
          { status: 409 },
        ),
    );
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Booking already cancelled');
    // The list was stale: it is re-read so the ticket tells the truth behind the dialog.
    await waitFor(() => expect(backend.reads).toBe(2));
    await waitFor(() =>
      expect(within(screen.getByRole('article')).getByText('Cancelled')).toBeInTheDocument(),
    );
    expect(dialog).toBeInTheDocument();
  });

  it('leaves only a Close button after a 409, since confirming again cannot work', async () => {
    mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]], () =>
      HttpResponse.json(
        { error: { code: 'BOOKING_ALREADY_CANCELLED', message: 'Booking already cancelled' } },
        { status: 409 },
      ),
    );
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: 'Yes, cancel it' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Keep booking' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the confirm button after a failure that may pass on a retry', async () => {
    mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]], () =>
      HttpResponse.json(
        { error: { code: 'INTERNAL', message: 'The server is having trouble' } },
        { status: 500 },
      ),
    );
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Yes, cancel it' })).toBeEnabled();
  });

  it('shows the confirm button again when the dialog is opened after a 409', async () => {
    mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]], () =>
      HttpResponse.json({ error: { code: 'X', message: 'Nope' } }, { status: 409 }),
    );
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));

    expect(screen.getByRole('button', { name: 'Yes, cancel it' })).toBeInTheDocument();
  });

  it('forgets an old error when the dialog is opened again', async () => {
    mockBackend([[makeBooking({ event: { name: 'Rock Night' } })]], () =>
      HttpResponse.json(
        { error: { code: 'EVENT_ALREADY_STARTED', message: 'This event has already started' } },
        { status: 409 },
      ),
    );
    await renderBookings();
    await screen.findByRole('heading', { name: 'Rock Night' });
    const user = userEvent.setup();

    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));
    await user.click(ticketFor('Rock Night').getByRole('button', { name: 'Cancel booking' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('closes cancelling once the event starts while the page is open', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      mockBackend([
        [
          makeBooking({
            event: { name: 'Soon', dateTime: new Date(Date.now() + 60_000).toISOString() },
          }),
        ],
      ]);
      await renderBookings();
      await screen.findByRole('heading', { name: 'Soon' });
      expect(ticketFor('Soon').getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(90_000);
      });

      expect(ticketFor('Soon').queryByRole('button', { name: 'Cancel booking' })).toBeNull();
      expect(ticketFor('Soon').getByText('Event already started')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('invites you to browse events when there are no bookings', async () => {
    mockBackend([[]]);
    await renderBookings();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('shows the error and lets you try again when loading fails', async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/bookings/me`, () =>
        calls++ === 0
          ? HttpResponse.json(
              { error: { code: 'INTERNAL', message: 'The server is having trouble' } },
              { status: 500 },
            )
          : HttpResponse.json([makeBooking({ event: { name: 'Rock Night' } })]),
      ),
    );
    await renderBookings();
    const user = userEvent.setup();

    expect(await screen.findByRole('alert')).toHaveTextContent('The server is having trouble');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
