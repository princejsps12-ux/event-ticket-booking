/**
 * A frontend-only UX limit. The backend's rule stays "tickets <= seats available"; this just keeps
 * one person from reserving a whole venue by accident.
 */
export const MAX_TICKETS_PER_BOOKING = 10;

export type BookingState =
  | { canBook: true; maxTickets: number; cappedByPolicy: boolean }
  | { canBook: false; reason: string };

/**
 * Started is checked before sold out (as the backend does): a started event stays closed, while
 * seats can come back through a cancellation. The start instant itself counts as started.
 */
export function getBookingState(
  event: { dateTime: string; seatsAvailable: number },
  now: Date,
): BookingState {
  if (new Date(event.dateTime).getTime() <= now.getTime()) {
    return { canBook: false, reason: 'Already started' };
  }
  if (event.seatsAvailable <= 0) {
    return { canBook: false, reason: 'Sold out' };
  }
  return {
    canBook: true,
    maxTickets: Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING),
    cappedByPolicy: event.seatsAvailable > MAX_TICKETS_PER_BOOKING,
  };
}

export function clampTickets(count: number, max: number): number {
  if (Number.isNaN(count)) return 1;
  return Math.min(Math.max(Math.floor(count), 1), max);
}

export type CancelState = { canCancel: true } | { canCancel: false; reason: string };

/**
 * Mirrors the backend: only a CONFIRMED booking for an event that has not started can be
 * cancelled. "Cancelled" is named before "started" because a cancelled booking stays cancelled.
 */
export function getCancelState(
  booking: { status: 'CONFIRMED' | 'CANCELLED'; event: { dateTime: string } },
  now: Date,
): CancelState {
  if (booking.status === 'CANCELLED') return { canCancel: false, reason: 'Already cancelled' };
  if (new Date(booking.event.dateTime).getTime() <= now.getTime()) {
    return { canCancel: false, reason: 'Event already started' };
  }
  return { canCancel: true };
}
