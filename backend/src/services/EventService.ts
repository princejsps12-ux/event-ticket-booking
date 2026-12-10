import { Event, EventSearchCriteria, NewEvent } from '../domain/event';
import { ValidationError } from '../errors/AppError';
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

  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    const { minPrice, maxPrice } = criteria;
    if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) {
      throw new ValidationError('minPrice must not be greater than maxPrice');
    }

    return this.events.find({
      startsFrom: this.now(),
      nameContains: criteria.name,
      venueContains: criteria.venue,
      category: criteria.category,
      minPrice,
      maxPrice,
    });
  }
}
