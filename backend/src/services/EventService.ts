import { Event, EventSearchCriteria, NewEvent } from '../domain/event';
import { EventRepository } from '../repositories/EventRepository';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  create(input: NewEvent): Promise<Event> {
    return this.events.create(input);
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.find({ startsFrom: this.now() });
  }

  search(criteria: EventSearchCriteria): Promise<Event[]> {
    return this.events.find({
      startsFrom: this.now(),
      nameContains: criteria.name,
      venueContains: criteria.venue,
      category: criteria.category,
    });
  }
}
