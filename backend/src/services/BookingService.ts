import { Booking, BookingWithEvent } from '../domain/booking';
import {
  EventAlreadyStartedError,
  EventNotFoundError,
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

  cancel(_userId: string, bookingId: string): Promise<Booking> {
    return this.bookings.cancel({ id: bookingId, now: this.now() });
  }

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const now = this.now();
    const booking = await this.bookings.bookTickets({ userId, eventId, tickets, now });
    if (booking) return booking;

    // Nothing was booked. The repository only knows "no row matched", so find out why. A started
    // event is checked before seats because it is the reason that never goes away.
    const event = await this.events.findById(eventId);
    if (!event) throw new EventNotFoundError();
    if (event.dateTime <= now) throw new EventAlreadyStartedError();
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}
