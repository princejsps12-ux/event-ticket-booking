import { Booking, BookingWithEvent, NewBooking } from '../domain/booking';
import { Failed, Outcome, Succeeded } from './Outcome';

export interface BookTicketsRequest extends NewBooking {
  /**
   * The instant of the booking. It is recorded as bookedAt and is also the instant the request is
   * judged at: only events starting after it can be booked.
   */
  bookedAt: Date;
}

export interface CancelBookingRequest {
  id: string;
  /**
   * The instant of cancellation. It is recorded as cancelledAt and is also the instant the
   * request is judged at: only events starting after it can be cancelled.
   */
  cancelledAt: Date;
}

/** Why a booking was refused. Not enough seats says how many are left, for the error message. */
export type BookTicketsOutcome =
  | Succeeded<Booking>
  | Failed<'EVENT_NOT_FOUND' | 'EVENT_STARTED'>
  | (Failed<'NOT_ENOUGH_SEATS'> & { seatsLeft: number });

export type CancelBookingOutcome = Outcome<
  Booking,
  'BOOKING_NOT_FOUND' | 'ALREADY_CANCELLED' | 'EVENT_STARTED'
>;

export interface BookingRepository {
  /** The booking with its event's details, or null when no booking has this id. */
  findById(id: string): Promise<BookingWithEvent | null>;

  /** All of a user's bookings, cancelled ones included, newest first. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;

  /**
   * Takes the seats and records the booking in one transaction, or reports why it could not.
   * Nothing changes when the outcome is a failure. The seat and start-time rules are evaluated by
   * the database inside that one UPDATE, so concurrent requests can never oversell.
   */
  bookTickets(request: BookTicketsRequest): Promise<BookTicketsOutcome>;

  /**
   * Cancels the booking and gives its tickets back to the event in one transaction, or reports
   * why it could not. Nothing changes when the outcome is a failure. Only a CONFIRMED booking of
   * an event that has not started can be cancelled, decided inside one UPDATE, so two
   * simultaneous cancels can never both return the seats.
   */
  cancel(request: CancelBookingRequest): Promise<CancelBookingOutcome>;
}
