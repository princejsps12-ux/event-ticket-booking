import { Booking, BookingWithEvent } from '../domain/booking';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  EventNotFoundError,
  ForbiddenError,
  NotEnoughSeatsError,
} from '../errors/AppError';
import { BookingRepository } from '../repositories/BookingRepository';
import { EventRepository } from '../repositories/EventRepository';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }

  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new BookingNotFoundError();
    if (booking.userId !== userId)
      throw new ForbiddenError('You can only cancel your own bookings');

    const now = this.now();
    const cancelled = await this.bookings.cancel({ id: bookingId, cancelledAt: now });
    if (cancelled) return cancelled;

    // Nothing was cancelled: say why, from the booking as it is now (not as we read it above,
    // which a concurrent cancel may have changed). "Already cancelled" is checked first.
    const current = await this.bookings.findById(bookingId);
    if (!current) throw new BookingNotFoundError();
    if (current.status === 'CANCELLED') throw new BookingAlreadyCancelledError();
    throw new EventAlreadyStartedError();
  }

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const now = this.now();
    const booking = await this.bookings.bookTickets({ userId, eventId, tickets, bookedAt: now });
    if (booking) return booking;

    // Nothing was booked. The repository only knows "no row matched", so find out why. A started
    // event is checked before seats because it is the reason that never goes away.
    const event = await this.events.findById(eventId);
    if (!event) throw new EventNotFoundError();
    if (event.dateTime <= now) throw new EventAlreadyStartedError();
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}
