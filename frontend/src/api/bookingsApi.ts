/** Stub: behaviour comes in the green commit. */
import type { HttpClient } from './httpClient';
import type { BookingDto } from './types';

export interface BookingsApi {
  book(eventId: string, tickets: number): Promise<BookingDto>;
}

export function createBookingsApi(_http: HttpClient): BookingsApi {
  return { book: async () => ({}) as BookingDto };
}
