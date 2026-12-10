import { Booking, BookingWithEvent, NewBooking } from '../domain/booking';

export interface BookTicketsRequest extends NewBooking {
  /** The instant the request is judged at: only events starting after it can be booked. */
  now: Date;
}

export interface CancelBookingRequest {
  id: string;
  /** The instant of cancellation, recorded as cancelledAt. */
  now: Date;
}

export interface BookingRepository {
  /** The booking with its event's details, or null when no booking has this id. */
  findById(id: string): Promise<BookingWithEvent | null>;
  /** All of a user's bookings, cancelled ones included, newest first. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;
  /**
   * Takes the seats and records the booking in one transaction. The seat count is lowered by a
   * single conditional UPDATE (seats left and event not started), so concurrent requests can never oversell. Null when nothing was
   * booked (and nothing changed) because no event row met the conditions.
   */
  /**
   * Cancels the booking and gives its tickets back to the event, in one transaction. The status
   * flip is a conditional UPDATE (only a CONFIRMED booking of an event that has not started), so two simultaneous cancels cannot
   * both return the seats. Null when nothing was cancelled (and nothing changed).
   */
  cancel(request: CancelBookingRequest): Promise<Booking | null>;

  bookTickets(request: BookTicketsRequest): Promise<Booking | null>;
}
