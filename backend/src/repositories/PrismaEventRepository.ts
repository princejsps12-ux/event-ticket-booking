import { Event, NewEvent } from '../domain/event';
import { EventCodeExistsError } from '../errors/AppError';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { EventFilter, EventRepository } from './EventRepository';

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

type EventRow = Awaited<ReturnType<PrismaClient['event']['create']>>;

/** Prisma hands back a Decimal object; the domain only ever sees the exact string. */
function toEvent(row: EventRow): Event {
  return { ...row, ticketPrice: row.ticketPrice.toFixed(2) };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(newEvent: NewEvent): Promise<Event> {
    try {
      return toEvent(await this.prisma.event.create({ data: newEvent }));
    } catch (error) {
      // The DB unique index is the source of truth, so concurrent requests can't both win.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new EventCodeExistsError(newEvent.code);
      }
      throw error;
    }
  }

  async find({ startsFrom }: EventFilter): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: { dateTime: { gte: startsFrom } },
      orderBy: [{ dateTime: 'asc' }, { code: 'asc' }],
    });
    return rows.map(toEvent);
  }
}
