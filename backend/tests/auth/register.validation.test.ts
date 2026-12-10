import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDb } from '../helpers/db';

const validBody = { name: 'Alice', email: 'alice@example.com', password: 'password123' };

describe('POST /api/auth/register validation', () => {
  const app = createApp();

  beforeEach(resetDb);

  it.each([
    ['an empty body', {}],
    ['a missing name', { ...validBody, name: undefined }],
    ['a blank name', { ...validBody, name: '   ' }],
    ['a missing email', { ...validBody, email: undefined }],
    ['an invalid email', { ...validBody, email: 'not-an-email' }],
    ['a missing password', { ...validBody, password: undefined }],
    ['a password shorter than 8 characters', { ...validBody, password: 'short12' }],
    ['a non-string password', { ...validBody, password: 12345678 }],
  ])('rejects %s with 400 and the shared error format', async (_label, body) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
    });
    expect(await prisma.user.count()).toBe(0);
  });

  it('accepts a password of exactly 8 characters', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, password: 'exactly8' });

    expect(response.status).toBe(201);
  });
});
