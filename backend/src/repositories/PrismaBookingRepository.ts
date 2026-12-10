import { Booking, BookingWithEvent } from '../domain/booking';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import {
  BookingRepository,
  BookTicketsOutcome,
  BookTicketsRequest,
  CancelBookingOutcome,
  CancelBookingRequest,
} from './BookingRepository';

type BookingRow = Awaited<ReturnType<PrismaClient['booking']['create']>>;

/** Prisma hands back Decimal objects; the domain only ever sees exact strings. */
function toBooking(row: BookingRow): Booking {
  return { ...row, unitPrice: row.unitPrice.toFixed(2), totalPrice: row.totalPrice.toFixed(2) };
}

const EVENT_SUMMARY = { event: { select: { name: true, venue: true, dateTime: true } } } as const;

type BookingWithEventRow = Prisma.BookingGetPayload<{ include: typeof EVENT_SUMMARY }>;

function toBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return { ...toBooking(row), event: row.event };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: EVENT_SUMMARY,
      // id breaks ties, so two bookings in the same millisecond still list in a stable order.
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toBookingWithEvent);
  }

  async findById(id: string): Promise<BookingWithEvent | null> {
    const row = await this.prisma.booking.findUnique({ where: { id }, include: EVENT_SUMMARY });
    return row && toBookingWithEvent(row);
  }

  /**
   * The "CONFIRMED and the event has not started" rule is part of the UPDATE's WHERE clause on
   * purpose: checking it first and writing afterwards would let two simultaneous cancels both
   * pass the check and both give the seats back. Only the request whose UPDATE actually flips the
   * status increments the seats; the other matches nothing. The reason is worked out afterwards,
   * and only for the request that lost.
   */
  async cancel({ id, cancelledAt }: CancelBookingRequest): Promise<CancelBookingOutcome> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const booking = await tx.booking.update({
          where: { id, status: 'CONFIRMED', event: { dateTime: { gt: cancelledAt } } },
          data: { status: 'CANCELLED', cancelledAt },
        });
        await tx.event.update({
          where: { id: booking.eventId },
          data: { seatsAvailable: { increment: booking.tickets } },
        });
        return { ok: true as const, value: toBooking(booking) };
      });
    } catch (error) {
      if (!isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) throw error;
      // Nothing was written: the transaction rolled back. "Already cancelled" is named before
      // "started" because a cancelled booking stays cancelled whatever the event does next.
      const current = await this.prisma.booking.findUnique({ where: { id } });
      if (!current) return { ok: false, reason: 'BOOKING_NOT_FOUND' };
      if (current.status === 'CANCELLED') return { ok: false, reason: 'ALREADY_CANCELLED' };
      return { ok: false, reason: 'EVENT_STARTED' };
    }
  }

  /**
   * The "enough seats and the event has not started" rule is part of the UPDATE's WHERE clause on
   * purpose: reading the seat count first and writing afterwards would let two requests both see
   * the last seat. Postgres re-checks the condition against the latest committed row, so only one
   * of them matches. The reason is worked out afterwards, and only for the request that lost.
   */
  async bookTickets({
    userId,
    eventId,
    tickets,
    bookedAt,
  }: BookTicketsRequest): Promise<BookTicketsOutcome> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const event = await tx.event.update({
          where: { id: eventId, seatsAvailable: { gte: tickets }, dateTime: { gt: bookedAt } },
          data: { seatsAvailable: { decrement: tickets } },
        });
        // The price comes from the row we just updated, so it is the price at booking time.
        const booking = await tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            bookedAt,
            unitPrice: event.ticketPrice,
            totalPrice: event.ticketPrice.mul(tickets),
          },
        });
        return { ok: true as const, value: toBooking(booking) };
      });
    } catch (error) {
      if (!isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) throw error;
      // Nothing was written: the transaction rolled back. A started event is named before a
      // lack of seats because it is the reason that never goes away. The comparison mirrors the
      // WHERE clause above (the event must start strictly after bookedAt).
      const event = await this.prisma.event.findUnique({ where: { id: eventId } });
      if (!event) return { ok: false, reason: 'EVENT_NOT_FOUND' };
      if (event.dateTime <= bookedAt) return { ok: false, reason: 'EVENT_STARTED' };
      return { ok: false, reason: 'NOT_ENOUGH_SEATS', seatsLeft: event.seatsAvailable };
    }
  }
}
