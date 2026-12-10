import { prisma } from '../../src/lib/prisma';
import { PrismaUserRepository } from '../../src/repositories/PrismaUserRepository';
import { resetDb } from '../helpers/db';

const newUser = {
  name: 'Alice',
  email: 'alice@example.com',
  passwordHash: 'hashed-password',
  role: 'USER' as const,
};

// The repository talks to the real test database. It reports a taken email as an outcome the
// service can act on, instead of throwing an HTTP-shaped error from the data layer.
describe('PrismaUserRepository.create', () => {
  const repository = new PrismaUserRepository(prisma);

  beforeEach(resetDb);

  it('returns the stored user as a successful outcome', async () => {
    const outcome = await repository.create(newUser);

    expect(outcome).toEqual({
      ok: true,
      value: expect.objectContaining({ id: expect.any(String), ...newUser }),
    });
  });

  it('reports a taken email as EMAIL_EXISTS instead of throwing, and stores nothing', async () => {
    await repository.create(newUser);

    await expect(repository.create(newUser)).resolves.toEqual({
      ok: false,
      reason: 'EMAIL_EXISTS',
    });
    expect(await prisma.user.count()).toBe(1);
  });
});
