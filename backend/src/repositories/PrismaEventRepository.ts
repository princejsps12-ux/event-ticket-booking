import { Event, EventUpdate, NewEvent } from '../domain/event';
import { PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import { EventFilter, EventRepository } from './EventRepository';
import { Outcome } from './Outcome';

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

  async create(newEvent: NewEvent): Promise<Outcome<Event, 'CODE_EXISTS'>> {
    try {
      return { ok: true, value: toEvent(await this.prisma.event.create({ data: newEvent })) };
    } catch (error) {
      // The DB unique index is the source of truth, so concurrent requests can't both win.
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION)) {
        return { ok: false, reason: 'CODE_EXISTS' };
      }
      throw error;
    }
  }

  async findByCode(code: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { code } });
    return row && toEvent(row);
  }

  async update(
    id: string,
    changes: EventUpdate,
  ): Promise<Outcome<Event, 'NOT_FOUND' | 'CODE_EXISTS'>> {
    try {
      const row = await this.prisma.event.update({ where: { id }, data: changes });
      return { ok: true, value: toEvent(row) };
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) {
        return { ok: false, reason: 'NOT_FOUND' };
      }
      // The code is the only unique column, so a unique violation here can only be a taken code.
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION)) {
        return { ok: false, reason: 'CODE_EXISTS' };
      }
      throw error;
    }
  }

  async addSeats(
    id: string,
    seats: number,
  ): Promise<Outcome<Event, 'NOT_FOUND' | 'SEAT_LIMIT_EXCEEDED'>> {
    try {
      // A single UPDATE ... SET seatsAvailable = seatsAvailable + n, so concurrent calls all count.
      const row = await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
      return { ok: true, value: toEvent(row) };
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) {
        return { ok: false, reason: 'NOT_FOUND' };
      }
      if (isKnownPrismaError(error, PrismaErrorCode.VALUE_OUT_OF_RANGE)) {
        return { ok: false, reason: 'SEAT_LIMIT_EXCEEDED' };
      }
      throw error;
    }
  }

  async restoreSeats(
    id: string,
    seats: number,
  ): Promise<Outcome<Event, 'NOT_FOUND' | 'HAS_CONFIRMED_BOOKINGS'>> {
    return this.prisma.$transaction(async (tx) => {
      // Lock the event row first. Booking and cancelling both update this row before they commit,
      // so once we hold the lock no booking can appear between the check below and the write,
      // and any booking already in flight has finished and is visible to the count.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;
      if (locked.length === 0) return { ok: false, reason: 'NOT_FOUND' } as const;

      const confirmed = await tx.booking.count({ where: { eventId: id, status: 'CONFIRMED' } });
      if (confirmed > 0) return { ok: false, reason: 'HAS_CONFIRMED_BOOKINGS' } as const;

      const row = await tx.event.update({ where: { id }, data: { seatsAvailable: seats } });
      return { ok: true, value: toEvent(row) } as const;
    });
  }

  async delete(id: string): Promise<Outcome<void, 'NOT_FOUND' | 'HAS_BOOKINGS'>> {
    try {
      await this.prisma.event.delete({ where: { id } });
      return { ok: true, value: undefined };
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) {
        return { ok: false, reason: 'NOT_FOUND' };
      }
      // Booking.eventId is ON DELETE RESTRICT: the database refuses, whatever the code did before.
      if (isKnownPrismaError(error, PrismaErrorCode.FOREIGN_KEY_VIOLATION)) {
        return { ok: false, reason: 'HAS_BOOKINGS' };
      }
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
    // Prisma drops any filter whose value is undefined, so a criterion the caller left out simply
    // is not part of the query; no per-field "if given" branches are needed.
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
