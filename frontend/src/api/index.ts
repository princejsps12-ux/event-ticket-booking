import { createAuthApi, type AuthApi } from './authApi';
import { createBookingsApi, type BookingsApi } from './bookingsApi';
import { createEventsApi, type EventsApi } from './eventsApi';
import { createHttpClient, type HttpClientConfig } from './httpClient';

/** Everything a component may ask of the backend. Components never call fetch themselves. */
export interface Api {
  auth: AuthApi;
  events: EventsApi;
  bookings: BookingsApi;
}

export function createApi(config: HttpClientConfig): Api {
  const http = createHttpClient(config);
  return {
    auth: createAuthApi(http),
    events: createEventsApi(http),
    bookings: createBookingsApi(http),
  };
}
