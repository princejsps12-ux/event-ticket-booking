import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDb } from '../helpers/db';

const validBody = { name: 'Alice', email: 'alice@example.com', password: 'password123' };

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(resetDb);

  it('creates a user and returns it without the password', async () => {
    const response = await request(app).post('/api/auth/register').send(validBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: expect.any(String),
    });
  });

  it('stores a bcrypt hash, never the plaintext password', async () => {
    await request(app).post('/api/auth/register').send(validBody);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: validBody.email } });
    expect(stored.passwordHash).not.toBe(validBody.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(await bcrypt.compare(validBody.password, stored.passwordHash)).toBe(true);
  });

  it('always creates a USER, ignoring a role sent in the body', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.role).toBe('USER');
    const stored = await prisma.user.findUniqueOrThrow({ where: { email: validBody.email } });
    expect(stored.role).toBe('USER');
  });
});
