import { seedAdmin } from '../../src/seed/seedAdmin';
import { PasswordHasher } from '../../src/security/PasswordHasher';
import { fakeUserRepository } from '../helpers/fakeUserRepository';

const adminEnv = {
  ADMIN_NAME: 'Site Admin',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'a-strong-admin-password',
};

// Two seed runs can overlap: the second one sees no user, then loses the race to create it.
describe('seedAdmin when the email is taken between the lookup and the insert', () => {
  it('fails with a clear message instead of claiming it created the admin', async () => {
    const users = fakeUserRepository();
    users.findByEmail.mockResolvedValue(null);
    users.create.mockResolvedValue({ ok: false, reason: 'EMAIL_EXISTS' });
    const passwordHasher: PasswordHasher = {
      hash: jest.fn().mockResolvedValue('hashed'),
      compare: jest.fn(),
    };

    await expect(seedAdmin({ users, passwordHasher }, adminEnv)).rejects.toThrow(
      /admin@example.com.*already exists/,
    );
  });
});
