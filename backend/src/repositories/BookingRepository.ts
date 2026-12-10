import { Booking, NewBooking } from '../domain/booking';

export interface BookingRepository {
  /**
   * Takes the seats and records the booking in one transaction. The seat count is lowered by a
   * single conditional UPDATE, so concurrent requests can never oversell. Null when nothing was
   * booked (and nothing changed) because no event row met the conditions.
   */
  bookTickets(request: NewBooking): Promise<Booking | null>;
}
