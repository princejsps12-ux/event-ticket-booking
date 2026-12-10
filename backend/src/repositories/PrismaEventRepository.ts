import { Event, EventUpdate, NewEvent } from '../domain/event';
import {
  EventCodeExistsError,
  EventHasBookingsError,
  SeatLimitExceededError,
} from '../errors/AppError';
import { PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import { EventFilter, EventRepository } from './EventRepository';

/** Prisma passes `contains` straight into LIKE, so %, _ and \ would act as wildcards. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

function containsInsensitive(text: string | undefined) {
  return text ? { contains: escapeLike(text), mode: 'insensitive' as const } : undefined;
}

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
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION)) {
        throw new EventCodeExistsError(newEvent.code);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row && toEvent(row);
  }

  async update(id: string, changes: EventUpdate): Promise<Event | null> {
    try {
      return toEvent(await this.prisma.event.update({ where: { id }, data: changes }));
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) return null;
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION) && changes.code) {
        throw new EventCodeExistsError(changes.code);
      }
      throw error;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    try {
      // A single UPDATE ... SET seatsAvailable = seatsAvailable + n, so concurrent calls all count.
      const row = await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
      return toEvent(row);
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) return null;
      if (isKnownPrismaError(error, PrismaErrorCode.VALUE_OUT_OF_RANGE))
        throw new SeatLimitExceededError();
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.event.delete({ where: { id } });
      return true;
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) return false;
      // Booking.eventId is ON DELETE RESTRICT: the database refuses, whatever the code did before.
      if (isKnownPrismaError(error, PrismaErrorCode.FOREIGN_KEY_VIOLATION))
        throw new EventHasBookingsError();
      throw error;
    }
  }

  async find({
    startsFrom,
    startsTo,
    nameContains,
    venueContains,
    category,
    minPrice,
    maxPrice,
  }: EventFilter): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        dateTime: { gte: startsFrom, lte: startsTo },
        name: containsInsensitive(nameContains),
        venue: containsInsensitive(venueContains),
        category,
        ticketPrice: { gte: minPrice, lte: maxPrice },
      },
      orderBy: [{ dateTime: 'asc' }, { code: 'asc' }],
    });
    return rows.map(toEvent);
  }
}
