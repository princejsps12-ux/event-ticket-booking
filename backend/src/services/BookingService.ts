import { Booking } from '../domain/booking';
import { EventNotFoundError, NotEnoughSeatsError } from '../errors/AppError';
import { BookingRepository } from '../repositories/BookingRepository';
import { EventRepository } from '../repositories/EventRepository';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const booking = await this.bookings.bookTickets({ userId, eventId, tickets });
    if (booking) return booking;

    // Nothing was booked. The repository only knows "no row matched", so find out why.
    const event = await this.events.findById(eventId);
    if (!event) throw new EventNotFoundError();
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}
