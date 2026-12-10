import { Event, EventCategory, EventUpdate, NewEvent } from '../domain/event';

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
  create(newEvent: NewEvent): Promise<Event>;
  /** The event, or null when no event has this id. */
  findById(id: string): Promise<Event | null>;
  /** The updated event, or null when no event has this id. */
  update(id: string, changes: EventUpdate): Promise<Event | null>;
  /** Atomically raises the seat count; null when no event has this id. */
  addSeats(id: string, seats: number): Promise<Event | null>;
  /** True when an event was deleted, false when no event has this id. */
  delete(id: string): Promise<boolean>;
  /** Matching events, soonest first. */
  find(filter: EventFilter): Promise<Event[]>;
}
