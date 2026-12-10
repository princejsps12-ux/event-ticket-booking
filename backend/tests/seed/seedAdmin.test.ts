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

    expect(result).toEqual({ created: true, email: 'admin@example.com' });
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

  it('is idempotent: running twice keeps one admin and does not touch the password', async () => {
    await runSeed();
    const before = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });

    const second = await runSeed({ ...adminEnv, ADMIN_PASSWORD: 'a-different-password' });

    expect(second).toEqual({ created: false, email: 'admin@example.com' });
    expect(await prisma.user.count()).toBe(1);
    const after = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(after.passwordHash).toBe(before.passwordHash);
  });

  it('refuses to silently promote an existing non-admin user', async () => {
    await createUser({ email: 'admin@example.com', role: 'USER' });

    await expect(runSeed()).rejects.toThrow(/not an ADMIN/);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(user.role).toBe('USER');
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
