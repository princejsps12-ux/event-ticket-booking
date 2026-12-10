import { Booking } from '../domain/booking';
import { BookingRepository } from '../repositories/BookingRepository';

export class BookingService {
  constructor(private readonly bookings: BookingRepository) {}

  book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.bookings.bookTickets({ userId, eventId, tickets });
  }
}
