import type { HttpClient, QueryParams } from './httpClient';
import type { EventCategory, EventDto, EventInput, EventUpdate } from './types';

/** What the filter bar edits: plain form strings, '' meaning "not set". */
export interface EventFilters {
  name: string;
  venue: string;
  category: EventCategory | '';
  /** Local calendar days from <input type="date">, as YYYY-MM-DD. */
  dateFrom: string;
  dateTo: string;
  /** Decimal strings such as "49.99". They stay strings all the way to the backend. */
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

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The backend reads a bare YYYY-MM-DD as a UTC day, but people pick days on their own calendar
 * (and see event times in local time). So the day is turned into exact instants: the start or
 * the very end of that local day. Returns undefined for something that is not a real day.
 */
function localDayToInstant(day: string, edge: 'start' | 'end'): string | undefined {
  const match = DAY.exec(day);
  if (!match) return undefined;
  const [year, month, date] = match.slice(1).map(Number) as [number, number, number];
  const instant =
    edge === 'start'
      ? new Date(year, month - 1, date, 0, 0, 0, 0)
      : new Date(year, month - 1, date, 23, 59, 59, 999);
  const isRealDay =
    instant.getFullYear() === year &&
    instant.getMonth() === month - 1 &&
    instant.getDate() === date;
  return isRealDay ? instant.toISOString() : undefined;
}

function text(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function toSearchParams(filters: Partial<EventFilters>): QueryParams {
  const params: QueryParams = {
    name: text(filters.name),
    venue: text(filters.venue),
    category: text(filters.category),
    minPrice: text(filters.minPrice),
    maxPrice: text(filters.maxPrice),
    dateFrom: filters.dateFrom ? localDayToInstant(filters.dateFrom, 'start') : undefined,
    dateTo: filters.dateTo ? localDayToInstant(filters.dateTo, 'end') : undefined,
  };
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));
}

export interface EventsApi {
  search(filters?: Partial<EventFilters>): Promise<EventDto[]>;
  /** The next four are admin-only: anyone else gets a 403 ApiError. */
  create(input: EventInput): Promise<EventDto>;
  update(id: string, changes: EventUpdate): Promise<EventDto>;
  remove(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventDto>;
}

export function createEventsApi(http: HttpClient): EventsApi {
  return {
    search: (filters = {}) => http.get<EventDto[]>('/api/events/search', toSearchParams(filters)),
    create: (input) => http.post('/api/events', input),
    update: (id, changes) => http.put(`/api/events/${encodeURIComponent(id)}`, changes),
    remove: (id) => http.delete(`/api/events/${encodeURIComponent(id)}`),
    addSeats: (id, seats) =>
      http.post(`/api/events/${encodeURIComponent(id)}/add-seats`, { seats }),
  };
}
