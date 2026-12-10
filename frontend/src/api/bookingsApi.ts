import type { HttpClient } from './httpClient';
import type { BookingDto } from './types';

export interface BookingsApi {
  book(eventId: string, tickets: number): Promise<BookingDto>;
}

export function createBookingsApi(http: HttpClient): BookingsApi {
  return {
    book: (eventId, tickets) =>
      http.post(`/api/events/${encodeURIComponent(eventId)}/book`, { tickets }),
  };
}
