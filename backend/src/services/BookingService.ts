import { Booking } from '../domain/booking';
import { EventNotFoundError } from '../errors/AppError';
import { BookingRepository } from '../repositories/BookingRepository';

export class BookingService {
  constructor(private readonly bookings: BookingRepository) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const booking = await this.bookings.bookTickets({ userId, eventId, tickets });
    if (!booking) throw new EventNotFoundError();
    return booking;
  }
}
