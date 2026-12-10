import { Event, NewEvent } from '../domain/event';

export interface EventRepository {
  create(newEvent: NewEvent): Promise<Event>;
}
