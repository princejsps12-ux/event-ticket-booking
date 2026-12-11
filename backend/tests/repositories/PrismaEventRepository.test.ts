import { MAX_SEATS, NewEvent } from '../../src/domain/event';
import { prisma } from '../../src/lib/prisma';
import { PrismaEventRepository } from '../../src/repositories/PrismaEventRepository';
import { createBooking, createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

const newEvent: NewEvent = {
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'Main Hall',
  category: 'CONCERT',
  dateTime: daysFromNow(30),
  ticketPrice: '49.99',
  seatsAvailable: 100,
};

// Real test database. Every way a call can fail for a domain reason is an outcome the service
// maps to an AppError; the data layer never throws an HTTP-shaped error.
describe('PrismaEventRepository', () => {
  const repository = new PrismaEventRepository(prisma);

  beforeEach(resetDb);

  describe('findByCode', () => {
    it('returns the event with that code', async () => {
      const created = await createEvent({ code: 'EVT-9', name: 'Found Me' });

      const found = await repository.findByCode('EVT-9');

      expect(found?.id).toBe(created.id);
      expect(found?.name).toBe('Found Me');
    });

    it('returns null for an unknown code', async () => {
      await createEvent({ code: 'EVT-9' });

      expect(await repository.findByCode('EVT-1')).toBeNull();
    });
  });

  describe('create', () => {
    it('returns the stored event as a successful outcome', async () => {
      const outcome = await repository.create(newEvent);

      expect(outcome).toEqual({
        ok: true,
        value: expect.objectContaining({ id: expect.any(String), ...newEvent }),
      });
    });

    it('reports a taken code as CODE_EXISTS instead of throwing', async () => {
      await createEvent({ code: 'EVT-1' });

      await expect(repository.create(newEvent)).resolves.toEqual({
        ok: false,
        reason: 'CODE_EXISTS',
      });
      expect(await prisma.event.count()).toBe(1);
    });
  });

  describe('update', () => {
    it('returns the updated event as a successful outcome', async () => {
      const event = await createEvent({ name: 'Old name' });

      const outcome = await repository.update(event.id, { name: 'New name' });

      expect(outcome).toEqual({
        ok: true,
        value: expect.objectContaining({ id: event.id, name: 'New name' }),
      });
    });

    it('reports an unknown id as NOT_FOUND', async () => {
      await expect(repository.update(UNKNOWN_ID, { name: 'New name' })).resolves.toEqual({
        ok: false,
        reason: 'NOT_FOUND',
      });
    });

    it('reports a code used by another event as CODE_EXISTS and changes nothing', async () => {
      await createEvent({ code: 'TAKEN' });
      const event = await createEvent({ code: 'MINE' });

      await expect(repository.update(event.id, { code: 'TAKEN' })).resolves.toEqual({
        ok: false,
        reason: 'CODE_EXISTS',
      });
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).code).toBe('MINE');
    });
  });

  describe('addSeats', () => {
    it('returns the event with the seats added as a successful outcome', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const outcome = await repository.addSeats(event.id, 5);

      expect(outcome).toEqual({
        ok: true,
        value: expect.objectContaining({ id: event.id, seatsAvailable: 15 }),
      });
    });

    it('reports an unknown id as NOT_FOUND', async () => {
      await expect(repository.addSeats(UNKNOWN_ID, 5)).resolves.toEqual({
        ok: false,
        reason: 'NOT_FOUND',
      });
    });

    it('reports a total above the 32-bit maximum as SEAT_LIMIT_EXCEEDED and changes nothing', async () => {
      const event = await createEvent({ seatsAvailable: MAX_SEATS - 5 });

      await expect(repository.addSeats(event.id, 10)).resolves.toEqual({
        ok: false,
        reason: 'SEAT_LIMIT_EXCEEDED',
      });
      const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(stored.seatsAvailable).toBe(MAX_SEATS - 5);
    });
  });

  describe('restoreSeats', () => {
    it('sets the seat count to the given value when the event has no bookings', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      const outcome = await repository.restoreSeats(event.id, 120);

      expect(outcome.ok && outcome.value.seatsAvailable).toBe(120);
      expect(
        (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable,
      ).toBe(120);
    });

    it('also restores when every booking is cancelled', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 98 });
      await createBooking({
        user,
        event,
        tickets: 2,
        status: 'CANCELLED',
        cancelledAt: new Date(),
      });

      const outcome = await repository.restoreSeats(event.id, 100);

      expect(outcome.ok).toBe(true);
      expect(
        (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable,
      ).toBe(100);
    });

    it('reports HAS_CONFIRMED_BOOKINGS and leaves the seats alone when a booking is confirmed', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 98 });
      await createBooking({ user, event, tickets: 2 });

      await expect(repository.restoreSeats(event.id, 100)).resolves.toEqual({
        ok: false,
        reason: 'HAS_CONFIRMED_BOOKINGS',
      });
      expect(
        (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable,
      ).toBe(98);
    });

    it('reports an unknown id as NOT_FOUND', async () => {
      await expect(repository.restoreSeats(UNKNOWN_ID, 100)).resolves.toEqual({
        ok: false,
        reason: 'NOT_FOUND',
      });
    });
  });

  describe('delete', () => {
    it('removes the event and reports success', async () => {
      const event = await createEvent();

      await expect(repository.delete(event.id)).resolves.toEqual({ ok: true, value: undefined });
      expect(await prisma.event.count()).toBe(0);
    });

    it('reports an unknown id as NOT_FOUND', async () => {
      await expect(repository.delete(UNKNOWN_ID)).resolves.toEqual({
        ok: false,
        reason: 'NOT_FOUND',
      });
    });

    it('reports an event with bookings as HAS_BOOKINGS and keeps it', async () => {
      const user = await createUser();
      const event = await createEvent();
      await createBooking({ user, event });

      await expect(repository.delete(event.id)).resolves.toEqual({
        ok: false,
        reason: 'HAS_BOOKINGS',
      });
      expect(await prisma.event.count()).toBe(1);
    });
  });
});
