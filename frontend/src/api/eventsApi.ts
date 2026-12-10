/** Stub: behaviour comes in the green commit. */
import type { HttpClient, QueryParams } from './httpClient';
import type { EventCategory, EventDto } from './types';

/** What the filter bar edits: plain form strings, '' meaning "not set". */
export interface EventFilters {
  name: string;
  venue: string;
  category: EventCategory | '';
  /** Local calendar days from <input type="date">, as YYYY-MM-DD. */
  dateFrom: string;
  dateTo: string;
  /** Decimal strings such as "49.99". */
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export function toSearchParams(_filters: Partial<EventFilters>): QueryParams {
  return {};
}

export interface EventsApi {
  search(filters?: Partial<EventFilters>): Promise<EventDto[]>;
}

export function createEventsApi(_http: HttpClient): EventsApi {
  return { search: async () => [] };
}
