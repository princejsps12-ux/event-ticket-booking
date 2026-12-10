import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createUser, resetDb } from '../helpers/db';

const validBody = { name: 'Alice', email: 'alice@example.com', password: 'password123' };

describe('POST /api/auth/register with an existing email', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
    await createUser({ email: 'alice@example.com' });
  });

  it('returns 409 EMAIL_ALREADY_EXISTS and creates nothing', async () => {
    const response = await request(app).post('/api/auth/register').send(validBody);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'EMAIL_ALREADY_EXISTS', message: expect.any(String) },
    });
    expect(await prisma.user.count()).toBe(1);
  });

  it('treats emails case-insensitively', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, email: 'Alice@Example.COM' });

    expect(response.status).toBe(409);
    expect(await prisma.user.count()).toBe(1);
  });

  it('stores and returns new emails in lowercase', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, email: 'Bob@Example.COM' });

    expect(response.status).toBe(201);
    expect(response.body.email).toBe('bob@example.com');
    expect(await prisma.user.findUnique({ where: { email: 'bob@example.com' } })).not.toBeNull();
  });
});
