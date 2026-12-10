import { Booking, BookingWithEvent } from '../../src/domain/booking';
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

const NOW = new Date('2027-06-01T12:00:00Z');
const BEFORE = new Date('2027-05-01T12:00:00Z');
const AFTER = new Date('2027-07-01T12:00:00Z');

function build() {
  const bookings = fakeBookingRepository();
  return { bookings, service: new BookingService(bookings, () => NOW) };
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

describe('BookingService.book', () => {
  it('hands the repository the user, event, tickets and the instant it books at', async () => {
    const { bookings, service } = build();
    bookings.bookTickets.mockResolvedValue({ ok: true, value: booking() });

    await service.book('user-1', 'event-1', 2);

    expect(bookings.bookTickets).toHaveBeenCalledWith({
      userId: 'user-1',
      eventId: 'event-1',
      tickets: 2,
      bookedAt: NOW,
    });
  });

  it('returns the booking when the repository confirmed it', async () => {
    const { bookings, service } = build();
    const confirmed = booking();
    bookings.bookTickets.mockResolvedValue({ ok: true, value: confirmed });

    await expect(service.book('user-1', 'event-1', 2)).resolves.toBe(confirmed);
  });

  describe('maps every reason the repository gives for booking nothing', () => {
    it('EVENT_NOT_FOUND: EventNotFoundError', async () => {
      const { bookings, service } = build();
      bookings.bookTickets.mockResolvedValue({ ok: false, reason: 'EVENT_NOT_FOUND' });

      await expect(service.book('user-1', 'event-1', 2)).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('EVENT_STARTED: EventAlreadyStartedError', async () => {
      const { bookings, service } = build();
      bookings.bookTickets.mockResolvedValue({ ok: false, reason: 'EVENT_STARTED' });

      await expect(service.book('user-1', 'event-1', 2)).rejects.toBeInstanceOf(
        EventAlreadyStartedError,
      );
    });

    it('NOT_ENOUGH_SEATS: NotEnoughSeatsError that reports the seats left', async () => {
      const { bookings, service } = build();
      bookings.bookTickets.mockResolvedValue({
        ok: false,
        reason: 'NOT_ENOUGH_SEATS',
        seatsLeft: 1,
      });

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
    bookings.cancel.mockResolvedValue({ ok: true, value: cancelled });

    await expect(service.cancel('user-1', 'booking-1')).resolves.toBe(cancelled);
    expect(bookings.cancel).toHaveBeenCalledWith({ id: 'booking-1', cancelledAt: NOW });
  });

  describe('maps every reason the repository gives for cancelling nothing', () => {
    it.each([
      ['BOOKING_NOT_FOUND', BookingNotFoundError],
      ['ALREADY_CANCELLED', BookingAlreadyCancelledError],
      ['EVENT_STARTED', EventAlreadyStartedError],
    ] as const)('%s: %p', async (reason, expected) => {
      const { bookings, service } = build();
      bookings.findById.mockResolvedValue(bookingWithEvent());
      bookings.cancel.mockResolvedValue({ ok: false, reason });

      await expect(service.cancel('user-1', 'booking-1')).rejects.toBeInstanceOf(expected);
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
