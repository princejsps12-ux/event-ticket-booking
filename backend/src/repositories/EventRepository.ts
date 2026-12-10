import { Event, NewEvent } from '../domain/event';

export interface EventFilter {
  /** Only events starting at or after this instant. */
  startsFrom?: Date;
}

export interface EventRepository {
  create(newEvent: NewEvent): Promise<Event>;
  /** Matching events, soonest first. */
  find(filter: EventFilter): Promise<Event[]>;
}
