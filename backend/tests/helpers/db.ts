import bcrypt from 'bcrypt';
import { Prisma } from '../../src/generated/prisma/client';
import { prisma } from '../../src/lib/prisma';

export async function resetDb(): Promise<void> {
  // Bookings first: their foreign keys are ON DELETE RESTRICT.
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

interface CreateEventInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  dateTime?: Date;
  ticketPrice?: string;
  seatsAvailable?: number;
}

export async function createEvent({
  code = 'EVT-1',
  name = 'Test Event',
  venue = 'Test Arena',
  category = 'CONCERT',
  dateTime = daysFromNow(30),
  ticketPrice = '50.00',
  seatsAvailable = 100,
}: CreateEventInput = {}) {
  return prisma.event.create({
    data: { code, name, venue, category, dateTime, ticketPrice, seatsAvailable },
  });
}

interface CreateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: 'USER' | 'ADMIN';
}

export async function createUser({
  name = 'Test User',
  email = 'user@example.com',
  password = 'password123',
  role = 'USER',
}: CreateUserInput = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  return prisma.user.create({ data: { name, email, passwordHash, role } });
}

interface CreateBookingInput {
  user: { id: string };
  event: { id: string; ticketPrice: Prisma.Decimal };
  tickets?: number;
  status?: 'CONFIRMED' | 'CANCELLED';
  bookedAt?: Date;
  cancelledAt?: Date | null;
}

/** Inserts a booking row directly, so a test controls bookedAt and status without the API. */
export async function createBooking({
  user,
  event,
  tickets = 1,
  status = 'CONFIRMED',
  bookedAt = new Date(),
  cancelledAt = null,
}: CreateBookingInput) {
  const unitPrice = event.ticketPrice;
  return prisma.booking.create({
    data: {
      userId: user.id,
      eventId: event.id,
      tickets,
      unitPrice,
      totalPrice: unitPrice.mul(tickets),
      status,
      bookedAt,
      cancelledAt,
    },
  });
}
