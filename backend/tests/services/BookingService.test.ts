import { Booking, BookingWithEvent } from '../../src/domain/booking';
import { Event } from '../../src/domain/event';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  EventNotFoundError,
  ForbiddenError,
  NotEnoughSeatsError,
} from '../../src/errors/AppError';
import { BookingService } from '../../src/services/BookingService';
import { fakeBookingRepository } from '../helpers/fakeBookingRepository';
import { fakeEventRepository } from '../helpers/fakeEventRepository';

const NOW = new Date('2027-06-01T12:00:00Z');
const BEFORE = new Date('2027-05-01T12:00:00Z');
const AFTER = new Date('2027-07-01T12:00:00Z');

function build() {
  const bookings = fakeBookingRepository();
  const events = fakeEventRepository();
  return { bookings, events, service: new BookingService(bookings, events, () => NOW) };
}

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'booking-1',
    userId: 'user-1',
    eventId: 'event-1',
    tickets: 2,
    unitPrice: '10.00',
    totalPrice: '20.00',
    status: 'CONFIRMED',
    bookedAt: BEFORE,
    cancelledAt: null,
    ...overrides,
  };
}

function bookingWithEvent(overrides: Partial<Booking> = {}): BookingWithEvent {
  return { ...booking(overrides), event: { name: 'Gig', venue: 'Hall', dateTime: AFTER } };
}

function event(overrides: Partial<Event> = {}): Event {
  return {
    id: 'event-1',
    code: 'EVT',
    name: 'Gig',
    venue: 'Hall',
    category: 'CONCERT',
    dateTime: AFTER,
    ticketPrice: '10.00',
    seatsAvailable: 5,
    createdAt: BEFORE,
    updatedAt: BEFORE,
    ...overrides,
  };
}

describe('BookingService.book', () => {
  it('hands the repository the user, event, tickets and the instant it books at', async () => {
    const { bookings, service } = build();
    bookings.bookTickets.mockResolvedValue(booking());

    await service.book('user-1', 'event-1', 2);

    expect(bookings.bookTickets).toHaveBeenCalledWith({
      userId: 'user-1',
      eventId: 'event-1',
      tickets: 2,
      bookedAt: NOW,
    });
  });

  it('returns the booking and asks no further questions when it succeeded', async () => {
    const { bookings, events, service } = build();
    const confirmed = booking();
    bookings.bookTickets.mockResolvedValue(confirmed);

    await expect(service.book('user-1', 'event-1', 2)).resolves.toBe(confirmed);
    expect(events.findById).not.toHaveBeenCalled();
  });

  describe('when nothing was booked, it names the reason', () => {
    it('unknown event: EventNotFoundError', async () => {
      const { bookings, events, service } = build();
      bookings.bookTickets.mockResolvedValue(null);
      events.findById.mockResolvedValue(null);

      await expect(service.book('user-1', 'event-1', 2)).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('event that has started: EventAlreadyStartedError, even when it is also sold out', async () => {
      const { bookings, events, service } = build();
      bookings.bookTickets.mockResolvedValue(null);
      events.findById.mockResolvedValue(event({ dateTime: BEFORE, seatsAvailable: 0 }));

      await expect(service.book('user-1', 'event-1', 2)).rejects.toBeInstanceOf(
        EventAlreadyStartedError,
      );
    });

    it('event starting exactly now counts as started', async () => {
      const { bookings, events, service } = build();
      bookings.bookTickets.mockResolvedValue(null);
      events.findById.mockResolvedValue(event({ dateTime: NOW }));

      await expect(service.book('user-1', 'event-1', 2)).rejects.toBeInstanceOf(
        EventAlreadyStartedError,
      );
    });

    it('upcoming event: NotEnoughSeatsError that reports the seats left', async () => {
      const { bookings, events, service } = build();
      bookings.bookTickets.mockResolvedValue(null);
      events.findById.mockResolvedValue(event({ seatsAvailable: 1 }));

      const error = await service.book('user-1', 'event-1', 2).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NotEnoughSeatsError);
      expect((error as NotEnoughSeatsError).message).toBe('Only 1 seat left');
    });
  });
});

describe('BookingService.cancel', () => {
  it('throws BookingNotFoundError for an unknown booking, without trying to cancel', async () => {
    const { bookings, service } = build();
    bookings.findById.mockResolvedValue(null);

    await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(
      BookingNotFoundError,
    );
    expect(bookings.cancel).not.toHaveBeenCalled();
  });

  it("throws ForbiddenError for someone else's booking, without trying to cancel", async () => {
    const { bookings, service } = build();
    bookings.findById.mockResolvedValue(bookingWithEvent({ userId: 'someone-else' }));

    await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(ForbiddenError);
    expect(bookings.cancel).not.toHaveBeenCalled();
  });

  it('cancels at the current instant and returns the cancelled booking', async () => {
    const { bookings, service } = build();
    const cancelled = booking({ status: 'CANCELLED', cancelledAt: NOW });
    bookings.findById.mockResolvedValue(bookingWithEvent());
    bookings.cancel.mockResolvedValue(cancelled);

    await expect(service.cancel('user-1', 'booking-1')).resolves.toBe(cancelled);
    expect(bookings.cancel).toHaveBeenCalledWith({ id: 'booking-1', cancelledAt: NOW });
  });

  describe('when nothing was cancelled, it names the reason from the booking as it is now', () => {
    it('now cancelled: BookingAlreadyCancelledError', async () => {
      const { bookings, service } = build();
      bookings.findById
        .mockResolvedValueOnce(bookingWithEvent())
        .mockResolvedValueOnce(bookingWithEvent({ status: 'CANCELLED', cancelledAt: BEFORE }));
      bookings.cancel.mockResolvedValue(null);

      await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(
        BookingAlreadyCancelledError,
      );
    });

    it('still confirmed: EventAlreadyStartedError', async () => {
      const { bookings, service } = build();
      bookings.findById.mockResolvedValue(bookingWithEvent());
      bookings.cancel.mockResolvedValue(null);

      await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(
        EventAlreadyStartedError,
      );
    });
  });
});

describe('BookingService.listForUser', () => {
  it("returns the repository's bookings for that user", async () => {
    const { bookings, service } = build();
    const mine = [bookingWithEvent()];
    bookings.findByUser.mockResolvedValue(mine);

    await expect(service.listForUser('user-1')).resolves.toBe(mine);
    expect(bookings.findByUser).toHaveBeenCalledWith('user-1');
  });
});
