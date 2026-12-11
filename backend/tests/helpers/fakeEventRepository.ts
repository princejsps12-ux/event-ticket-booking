import { EventRepository } from '../../src/repositories/EventRepository';

/** An in-memory stand-in for service unit tests: every method is a jest mock returning nothing. */
export function fakeEventRepository(): jest.Mocked<EventRepository> {
  return {
    create: jest.fn(),
    findByCode: jest.fn(),
    update: jest.fn(),
    addSeats: jest.fn(),
    restoreSeats: jest.fn(),
    delete: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
  };
}
