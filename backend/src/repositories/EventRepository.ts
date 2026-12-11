import { Event, EventCategory, EventUpdate, NewEvent } from '../domain/event';
import { Outcome } from './Outcome';

export interface EventFilter {
  /** Only events starting at or after this instant. */
  startsFrom?: Date;
  /** Only events starting at or before this instant. */
  startsTo?: Date;
  /** Case-insensitive substring of the event name. */
  nameContains?: string;
  /** Case-insensitive substring of the venue. */
  venueContains?: string;
  category?: EventCategory;
  /** Inclusive bounds as decimal strings. */
  minPrice?: string;
  maxPrice?: string;
}

export interface EventRepository {
  /** The stored event, or CODE_EXISTS when another event already has this code. */
  create(newEvent: NewEvent): Promise<Outcome<Event, 'CODE_EXISTS'>>;
  /** The event with this exact (already canonical) code, or null. */
  findByCode(code: string): Promise<Event | null>;
  /** The updated event, NOT_FOUND for an unknown id, or CODE_EXISTS when the new code is taken. */
  update(id: string, changes: EventUpdate): Promise<Outcome<Event, 'NOT_FOUND' | 'CODE_EXISTS'>>;
  /**
   * Atomically raises the seat count and returns the event. NOT_FOUND for an unknown id;
   * SEAT_LIMIT_EXCEEDED when the total would overflow the 32-bit seat column.
   */
  addSeats(id: string, seats: number): Promise<Outcome<Event, 'NOT_FOUND' | 'SEAT_LIMIT_EXCEEDED'>>;
  /**
   * Sets the seat count back to `seats`, but only while no CONFIRMED booking points at the event
   * (cancelled ones do not count: their seats are already back). NOT_FOUND for an unknown id;
   * HAS_CONFIRMED_BOOKINGS otherwise, with the count untouched. For resetting demo data, not for
   * the API: seats still change only through add-seats and bookings there.
   */
  restoreSeats(
    id: string,
    seats: number,
  ): Promise<Outcome<Event, 'NOT_FOUND' | 'HAS_CONFIRMED_BOOKINGS'>>;
  /**
   * Deletes the event. NOT_FOUND for an unknown id; HAS_BOOKINGS when any booking, cancelled
   * ones included, still points at it. The foreign key does the refusing, so there is no
   * check-then-delete race.
   */
  delete(id: string): Promise<Outcome<void, 'NOT_FOUND' | 'HAS_BOOKINGS'>>;
  /** Matching events, soonest first. */
  find(filter: EventFilter): Promise<Event[]>;
}
