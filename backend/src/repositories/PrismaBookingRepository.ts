import { Booking, NewBooking } from '../domain/booking';
import { PrismaClient } from '../generated/prisma/client';
import { BookingRepository } from './BookingRepository';

type BookingRow = Awaited<ReturnType<PrismaClient['booking']['create']>>;

/** Prisma hands back Decimal objects; the domain only ever sees exact strings. */
function toBooking(row: BookingRow): Booking {
  return { ...row, unitPrice: row.unitPrice.toFixed(2), totalPrice: row.totalPrice.toFixed(2) };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  bookTickets({ userId, eventId, tickets }: NewBooking): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.update({
        where: { id: eventId },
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
  }
}
