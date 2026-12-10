import type { HttpClient } from './httpClient';
import type { BookingDto, BookingWithEventDto } from './types';

export interface BookingsApi {
  book(eventId: string, tickets: number): Promise<BookingDto>;
  /** The signed-in user's bookings, newest first, each with its event's name, venue and start. */
  listMine(): Promise<BookingWithEventDto[]>;
  cancel(bookingId: string): Promise<BookingDto>;
}

export function createBookingsApi(http: HttpClient): BookingsApi {
  return {
    book: (eventId, tickets) =>
      http.post(`/api/events/${encodeURIComponent(eventId)}/book`, { tickets }),
    listMine: () => http.get('/api/bookings/me'),
    cancel: (bookingId) => http.post(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`),
  };
}
