import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { PrismaUserRepository } from '../../src/repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from '../../src/security/PasswordHasher';
import { seedAdmin } from '../../src/seed/seedAdmin';
import { createUser, resetDb } from '../helpers/db';

const adminEnv = {
  ADMIN_NAME: 'Site Admin',
  ADMIN_EMAIL: 'Admin@Example.com',
  ADMIN_PASSWORD: 'a-strong-admin-password',
};

function runSeed(env: Record<string, string | undefined> = adminEnv) {
  return seedAdmin(
    { users: new PrismaUserRepository(prisma), passwordHasher: new BcryptPasswordHasher(4) },
    env,
  );
}

describe('seedAdmin', () => {
  beforeEach(resetDb);

  it('creates an ADMIN from the ADMIN_* environment values with a hashed password', async () => {
    const result = await runSeed();

    expect(result).toEqual({ created: true, passwordUpdated: false, email: 'admin@example.com' });
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(admin.role).toBe('ADMIN');
    expect(admin.name).toBe('Site Admin');
    expect(admin.passwordHash).not.toBe(adminEnv.ADMIN_PASSWORD);
    expect(await bcrypt.compare(adminEnv.ADMIN_PASSWORD, admin.passwordHash)).toBe(true);
  });

  it('produces an admin who can log in and receives an ADMIN token', async () => {
    await runSeed();

    const response = await request(createApp())
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: adminEnv.ADMIN_PASSWORD });

    expect(response.status).toBe(200);
    const payload = JSON.parse(
      Buffer.from(response.body.token.split('.')[1], 'base64url').toString(),
    );
    expect(payload.role).toBe('ADMIN');
  });

  it('is idempotent: running twice with the same password keeps one admin and the same hash', async () => {
    await runSeed();
    const before = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });

    const second = await runSeed();

    expect(second).toEqual({ created: false, passwordUpdated: false, email: 'admin@example.com' });
    expect(await prisma.user.count()).toBe(1);
    const after = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(after.passwordHash).toBe(before.passwordHash);
  });

  describe('when ADMIN_PASSWORD no longer matches the stored hash', () => {
    const rotated = { ...adminEnv, ADMIN_PASSWORD: 'a-rotated-admin-password' };

    it('replaces the hash so only the new password works, and keeps everything else', async () => {
      await runSeed();
      const before = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });

      const result = await runSeed(rotated);

      expect(result).toEqual({ created: false, passwordUpdated: true, email: 'admin@example.com' });
      expect(await prisma.user.count()).toBe(1);
      const after = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
      expect(await bcrypt.compare(rotated.ADMIN_PASSWORD, after.passwordHash)).toBe(true);
      expect(await bcrypt.compare(adminEnv.ADMIN_PASSWORD, after.passwordHash)).toBe(false);
      expect({ ...after, passwordHash: '' }).toEqual({ ...before, passwordHash: '' });
    });

    it('lets the admin log in with the new password and refuses the old one', async () => {
      await runSeed();
      await runSeed(rotated);
      const app = createApp();

      const fresh = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: rotated.ADMIN_PASSWORD });
      const stale = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: adminEnv.ADMIN_PASSWORD });

      expect(fresh.status).toBe(200);
      expect(stale.status).toBe(401);
    });

    it('does not touch any other user', async () => {
      await runSeed();
      const other = await createUser({ email: 'other-admin@example.com', role: 'ADMIN' });
      const user = await createUser({ email: 'user@example.com', role: 'USER' });

      await runSeed(rotated);

      for (const untouched of [other, user]) {
        const after = await prisma.user.findUniqueOrThrow({ where: { id: untouched.id } });
        expect(after.passwordHash).toBe(untouched.passwordHash);
      }
    });
  });

  it('refuses to silently promote an existing non-admin user', async () => {
    await createUser({ email: 'admin@example.com', role: 'USER' });

    await expect(runSeed()).rejects.toThrow(/not an ADMIN/);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(user.role).toBe('USER');
    expect(await bcrypt.compare('password123', user.passwordHash)).toBe(true);
  });

  it.each([
    ['ADMIN_EMAIL is missing', { ...adminEnv, ADMIN_EMAIL: undefined }],
    ['ADMIN_EMAIL is not an email', { ...adminEnv, ADMIN_EMAIL: 'nope' }],
    ['ADMIN_PASSWORD is missing', { ...adminEnv, ADMIN_PASSWORD: undefined }],
    ['ADMIN_PASSWORD is shorter than 8 characters', { ...adminEnv, ADMIN_PASSWORD: 'short' }],
  ])('fails when %s', async (_label, env) => {
    await expect(runSeed(env)).rejects.toThrow(/ADMIN_/);
    expect(await prisma.user.count()).toBe(0);
  });
});
