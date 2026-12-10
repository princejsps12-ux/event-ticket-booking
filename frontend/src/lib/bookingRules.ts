/** Stub: behaviour comes in the green commit. */
export const MAX_TICKETS_PER_BOOKING = 10;

export type BookingState =
  | { canBook: true; maxTickets: number; cappedByPolicy: boolean }
  | { canBook: false; reason: string };

export function getBookingState(
  _event: { dateTime: string; seatsAvailable: number },
  _now: Date,
): BookingState {
  return { canBook: true, maxTickets: 0, cappedByPolicy: false };
}

export function clampTickets(_count: number, _max: number): number {
  return 0;
}
