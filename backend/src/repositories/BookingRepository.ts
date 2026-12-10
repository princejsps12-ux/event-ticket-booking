import { Booking, NewBooking } from '../domain/booking';

export interface BookingRepository {
  /**
   * Takes the seats and records the booking in one transaction. Null when nothing was booked
   * (and nothing changed) because the event could not be updated.
   */
  bookTickets(request: NewBooking): Promise<Booking | null>;
}
