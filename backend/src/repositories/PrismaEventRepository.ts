import { Event, NewEvent } from '../domain/event';
import { PrismaClient } from '../generated/prisma/client';
import { EventRepository } from './EventRepository';

type EventRow = Awaited<ReturnType<PrismaClient['event']['create']>>;

/** Prisma hands back a Decimal object; the domain only ever sees the exact string. */
function toEvent(row: EventRow): Event {
  return { ...row, ticketPrice: row.ticketPrice.toFixed(2) };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(newEvent: NewEvent): Promise<Event> {
    return toEvent(await this.prisma.event.create({ data: newEvent }));
  }
}
