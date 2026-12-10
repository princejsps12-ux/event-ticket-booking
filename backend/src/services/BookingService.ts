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

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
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

    const outcome = await this.bookings.cancel({ id: bookingId, cancelledAt: this.now() });
    if (outcome.ok) return outcome.value;

    switch (outcome.reason) {
      case 'BOOKING_NOT_FOUND':
        throw new BookingNotFoundError();
      case 'ALREADY_CANCELLED':
        throw new BookingAlreadyCancelledError();
      case 'EVENT_STARTED':
        throw new EventAlreadyStartedError();
    }
  }

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const outcome = await this.bookings.bookTickets({
      userId,
      eventId,
      tickets,
      bookedAt: this.now(),
    });
    if (outcome.ok) return outcome.value;

    switch (outcome.reason) {
      case 'EVENT_NOT_FOUND':
        throw new EventNotFoundError();
      case 'EVENT_STARTED':
        throw new EventAlreadyStartedError();
      case 'NOT_ENOUGH_SEATS':
        throw new NotEnoughSeatsError(outcome.seatsLeft);
    }
  }
}
