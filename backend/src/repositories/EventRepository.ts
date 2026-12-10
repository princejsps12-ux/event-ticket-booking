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
  /** The updated event, or null when no event has this id. */
  update(id: string, changes: EventUpdate): Promise<Event | null>;
  /** Matching events, soonest first. */
  find(filter: EventFilter): Promise<Event[]>;
}
