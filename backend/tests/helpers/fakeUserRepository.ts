import { UserRepository } from '../../src/repositories/UserRepository';

/** A stand-in for service unit tests: every method is a jest mock returning nothing. */
export function fakeUserRepository(): jest.Mocked<UserRepository> {
  return {
    create: jest.fn(),
    findByEmail: jest.fn(),
    updateAdminPasswordHash: jest.fn(),
  };
}
