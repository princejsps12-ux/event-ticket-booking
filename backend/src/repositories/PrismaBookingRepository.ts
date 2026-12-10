import { Booking, BookingWithEvent } from '../domain/booking';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { BookingRepository, BookTicketsRequest, CancelBookingRequest } from './BookingRepository';

const RECORD_NOT_FOUND = 'P2025';

type BookingRow = Awaited<ReturnType<PrismaClient['booking']['create']>>;

/** Prisma hands back Decimal objects; the domain only ever sees exact strings. */
function toBooking(row: BookingRow): Booking {
  return { ...row, unitPrice: row.unitPrice.toFixed(2), totalPrice: row.totalPrice.toFixed(2) };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: { select: { name: true, venue: true, dateTime: true } } },
      // id breaks ties, so two bookings in the same millisecond still list in a stable order.
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map((row) => ({ ...toBooking(row), event: row.event }));
  }

  cancel({ id, now }: CancelBookingRequest): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.update({
        where: { id },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return toBooking(booking);
    });
  }

  async bookTickets({
    userId,
    eventId,
    tickets,
    now,
  }: BookTicketsRequest): Promise<Booking | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const event = await tx.event.update({
          // The guard lives in the UPDATE itself: a read-then-write would let two requests both
          // see the last seat. Postgres re-checks it against the latest committed row.
          where: { id: eventId, seatsAvailable: { gte: tickets }, dateTime: { gt: now } },
          data: { seatsAvailable: { decrement: tickets } },
        });
        // The price comes from the row we just updated, so it is the price at booking time.
        const booking = await tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            unitPrice: event.ticketPrice,
            totalPrice: event.ticketPrice.mul(tickets),
          },
        });
        return toBooking(booking);
      });
    } catch (error) {
      // No row matched, so nothing was written and the transaction rolled back.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === RECORD_NOT_FOUND
      ) {
        return null;
      }
      throw error;
    }
  }
}
