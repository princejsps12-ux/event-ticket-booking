import { Booking, BookingWithEvent } from '../domain/booking';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import { BookingRepository, BookTicketsRequest, CancelBookingRequest } from './BookingRepository';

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

  async cancel({ id, cancelledAt }: CancelBookingRequest): Promise<Booking | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // The seats are returned only if THIS statement flipped the status: a concurrent cancel
        // finds the row already CANCELLED, matches nothing and gives nothing back.
        const booking = await tx.booking.update({
          where: { id, status: 'CONFIRMED', event: { dateTime: { gt: cancelledAt } } },
          data: { status: 'CANCELLED', cancelledAt },
        });
        await tx.event.update({
          where: { id: booking.eventId },
          data: { seatsAvailable: { increment: booking.tickets } },
        });
        return toBooking(booking);
      });
    } catch (error) {
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) return null;
      throw error;
    }
  }

  async bookTickets({
    userId,
    eventId,
    tickets,
    bookedAt,
  }: BookTicketsRequest): Promise<Booking | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const event = await tx.event.update({
          // The guard lives in the UPDATE itself: a read-then-write would let two requests both
          // see the last seat. Postgres re-checks it against the latest committed row.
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
        return toBooking(booking);
      });
    } catch (error) {
      // No row matched, so nothing was written and the transaction rolled back.
      if (isKnownPrismaError(error, PrismaErrorCode.RECORD_NOT_FOUND)) return null;
      throw error;
    }
  }
}
