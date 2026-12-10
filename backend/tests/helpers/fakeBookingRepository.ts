import { BookingRepository } from '../../src/repositories/BookingRepository';

/** A stand-in for service unit tests: every method is a jest mock returning nothing. */
export function fakeBookingRepository(): jest.Mocked<BookingRepository> {
  return {
    findByUser: jest.fn().mockResolvedValue([]),
    findById: jest.fn(),
    cancel: jest.fn(),
    bookTickets: jest.fn(),
  };
}
