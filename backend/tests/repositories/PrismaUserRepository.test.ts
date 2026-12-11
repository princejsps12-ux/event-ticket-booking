import { prisma } from '../../src/lib/prisma';
import { PrismaUserRepository } from '../../src/repositories/PrismaUserRepository';
import { createUser, resetDb } from '../helpers/db';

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

describe('PrismaUserRepository.updateAdminPasswordHash', () => {
  const repository = new PrismaUserRepository(prisma);

  beforeEach(resetDb);

  it('replaces the hash of the admin with that email and nothing else about them', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });

    await expect(
      repository.updateAdminPasswordHash('admin@example.com', 'new-hash'),
    ).resolves.toEqual({ ok: true, value: undefined });

    const after = await prisma.user.findUniqueOrThrow({ where: { id: admin.id } });
    expect(after.passwordHash).toBe('new-hash');
    expect({ ...after, passwordHash: '' }).toEqual({ ...admin, passwordHash: '' });
  });

  it('reports an unknown email as NOT_FOUND', async () => {
    await expect(repository.updateAdminPasswordHash('nobody@example.com', 'x')).resolves.toEqual({
      ok: false,
      reason: 'NOT_FOUND',
    });
  });

  it('never touches a USER, even one with that email', async () => {
    const user = await createUser({ email: 'admin@example.com', role: 'USER' });

    await expect(
      repository.updateAdminPasswordHash('admin@example.com', 'new-hash'),
    ).resolves.toEqual({ ok: false, reason: 'NOT_FOUND' });

    const after = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(after.passwordHash).toBe(user.passwordHash);
  });

  it('changes only the admin with that email, not another admin', async () => {
    await createUser({ email: 'admin@example.com', role: 'ADMIN' });
    const other = await createUser({ email: 'other-admin@example.com', role: 'ADMIN' });

    await repository.updateAdminPasswordHash('admin@example.com', 'new-hash');

    const after = await prisma.user.findUniqueOrThrow({ where: { id: other.id } });
    expect(after.passwordHash).toBe(other.passwordHash);
  });
});
