import { Booking, NewBooking } from '../domain/booking';

export interface BookingRepository {
  /** Takes the seats and records the booking in one transaction. */
  bookTickets(request: NewBooking): Promise<Booking>;
}
