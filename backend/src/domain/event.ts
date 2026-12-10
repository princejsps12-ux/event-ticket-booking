export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** Limits of the underlying columns: Decimal(10,2) and a 32-bit INTEGER. */
export const MAX_TICKET_PRICE = 99_999_999.99;
export const MAX_SEATS = 2_147_483_647;

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  /** Exact decimal string with two places (e.g. "49.99"): money is never a float. */
  ticketPrice: string;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export type NewEvent = Omit<Event, 'id' | 'createdAt' | 'updatedAt'>;

/** Admin edits. Seats are deliberately absent: they change only via add-seats and bookings. */
export type EventUpdate = Partial<Omit<NewEvent, 'seatsAvailable'>>;

/** What a caller may ask for; every field is optional and they combine with AND. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Inclusive bounds as decimal strings, e.g. "49.99". */
  minPrice?: string;
  maxPrice?: string;
  /** Inclusive instants. Giving dateFrom opts in to past events. */
  dateFrom?: Date;
  dateTo?: Date;
}
