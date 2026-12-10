import { Event, EventSearchCriteria, EventUpdate, NewEvent } from '../domain/event';
import { EventNotFoundError, ValidationError } from '../errors/AppError';
import { EventRepository } from '../repositories/EventRepository';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  create(input: NewEvent): Promise<Event> {
    return this.events.create(input);
  }

  async update(id: string, changes: EventUpdate): Promise<Event> {
    const event = await this.events.update(id, changes);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const event = await this.events.addSeats(id, seats);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (!deleted) throw new EventNotFoundError();
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.find({ startsFrom: this.now() });
  }

  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    const { minPrice, maxPrice, dateFrom, dateTo } = criteria;
    if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) {
      throw new ValidationError('minPrice must not be greater than maxPrice');
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ValidationError('dateFrom must not be after dateTo');
    }

    return this.events.find({
      // Upcoming only, unless the caller explicitly asks to start from an earlier date.
      startsFrom: dateFrom ?? this.now(),
      startsTo: dateTo,
      nameContains: criteria.name,
      venueContains: criteria.venue,
      category: criteria.category,
      minPrice,
      maxPrice,
    });
  }
}
