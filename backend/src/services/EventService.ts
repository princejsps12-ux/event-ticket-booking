import { Event, EventSearchCriteria, EventUpdate, NewEvent } from '../domain/event';
import {
  EventCodeExistsError,
  EventHasBookingsError,
  EventNotFoundError,
  SeatLimitExceededError,
  ValidationError,
} from '../errors/AppError';
import { EventRepository } from '../repositories/EventRepository';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async create(input: NewEvent): Promise<Event> {
    const created = await this.events.create(input);
    if (!created.ok) throw new EventCodeExistsError(input.code);
    return created.value;
  }

  async update(id: string, changes: EventUpdate): Promise<Event> {
    const updated = await this.events.update(id, changes);
    if (updated.ok) return updated.value;
    if (updated.reason === 'NOT_FOUND') throw new EventNotFoundError();
    // The code is the only unique column, so this update must have been setting one.
    throw new EventCodeExistsError(changes.code as string);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const added = await this.events.addSeats(id, seats);
    if (added.ok) return added.value;
    if (added.reason === 'NOT_FOUND') throw new EventNotFoundError();
    throw new SeatLimitExceededError();
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (deleted.ok) return;
    if (deleted.reason === 'NOT_FOUND') throw new EventNotFoundError();
    throw new EventHasBookingsError();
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
