import { Event, NewEvent } from '../domain/event';
import { EventRepository } from '../repositories/EventRepository';

export class EventService {
  constructor(private readonly events: EventRepository) {}

  create(input: NewEvent): Promise<Event> {
    return this.events.create(input);
  }
}
