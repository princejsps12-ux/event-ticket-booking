import { Event, NewEvent } from '../../src/domain/event';
import {
  EventCodeExistsError,
  EventHasBookingsError,
  EventNotFoundError,
  SeatLimitExceededError,
} from '../../src/errors/AppError';
import { EventService } from '../../src/services/EventService';
import { fakeEventRepository } from '../helpers/fakeEventRepository';

const event: Event = {
  id: 'event-1',
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'Main Hall',
  category: 'CONCERT',
  dateTime: new Date('2027-06-01T18:00:00Z'),
  ticketPrice: '49.99',
  seatsAvailable: 100,
  createdAt: new Date('2027-01-01T00:00:00Z'),
  updatedAt: new Date('2027-01-01T00:00:00Z'),
};

function build() {
  const repository = fakeEventRepository();
  return { repository, service: new EventService(repository) };
}

// The repository reports domain failures as outcomes; the service owns turning them into errors.
describe('EventService outcomes', () => {
  describe('create', () => {
    it('returns the created event', async () => {
      const { repository, service } = build();
      repository.create.mockResolvedValue({ ok: true, value: event });

      await expect(service.create(event as NewEvent)).resolves.toBe(event);
    });

    it('maps CODE_EXISTS to EventCodeExistsError naming the code', async () => {
      const { repository, service } = build();
      repository.create.mockResolvedValue({ ok: false, reason: 'CODE_EXISTS' });

      const error = await service.create(event as NewEvent).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(EventCodeExistsError);
      expect((error as EventCodeExistsError).message).toContain('EVT-1');
    });
  });

  describe('update', () => {
    it('returns the updated event', async () => {
      const { repository, service } = build();
      repository.update.mockResolvedValue({ ok: true, value: event });

      await expect(service.update('event-1', { name: 'New' })).resolves.toBe(event);
    });

    it('maps NOT_FOUND to EventNotFoundError', async () => {
      const { repository, service } = build();
      repository.update.mockResolvedValue({ ok: false, reason: 'NOT_FOUND' });

      await expect(service.update('event-1', { name: 'New' })).rejects.toBeInstanceOf(
        EventNotFoundError,
      );
    });

    it('maps CODE_EXISTS to EventCodeExistsError naming the new code', async () => {
      const { repository, service } = build();
      repository.update.mockResolvedValue({ ok: false, reason: 'CODE_EXISTS' });

      const error = await service.update('event-1', { code: 'TAKEN' }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(EventCodeExistsError);
      expect((error as EventCodeExistsError).message).toContain('TAKEN');
    });
  });

  describe('addSeats', () => {
    it('returns the event with its new seat count', async () => {
      const { repository, service } = build();
      repository.addSeats.mockResolvedValue({ ok: true, value: event });

      await expect(service.addSeats('event-1', 5)).resolves.toBe(event);
    });

    it('maps NOT_FOUND to EventNotFoundError', async () => {
      const { repository, service } = build();
      repository.addSeats.mockResolvedValue({ ok: false, reason: 'NOT_FOUND' });

      await expect(service.addSeats('event-1', 5)).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('maps SEAT_LIMIT_EXCEEDED to SeatLimitExceededError', async () => {
      const { repository, service } = build();
      repository.addSeats.mockResolvedValue({ ok: false, reason: 'SEAT_LIMIT_EXCEEDED' });

      await expect(service.addSeats('event-1', 5)).rejects.toBeInstanceOf(SeatLimitExceededError);
    });
  });

  describe('delete', () => {
    it('resolves quietly when the event was deleted', async () => {
      const { repository, service } = build();
      repository.delete.mockResolvedValue({ ok: true, value: undefined });

      await expect(service.delete('event-1')).resolves.toBeUndefined();
    });

    it('maps NOT_FOUND to EventNotFoundError', async () => {
      const { repository, service } = build();
      repository.delete.mockResolvedValue({ ok: false, reason: 'NOT_FOUND' });

      await expect(service.delete('event-1')).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('maps HAS_BOOKINGS to EventHasBookingsError', async () => {
      const { repository, service } = build();
      repository.delete.mockResolvedValue({ ok: false, reason: 'HAS_BOOKINGS' });

      await expect(service.delete('event-1')).rejects.toBeInstanceOf(EventHasBookingsError);
    });
  });
});
