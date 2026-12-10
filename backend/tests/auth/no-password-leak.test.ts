import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createUser, resetDb } from '../helpers/db';

/**
 * Regression guard: whatever the auth endpoints answer, the body must never contain
 * the password hash, the plaintext password or a passwordHash field.
 */
describe('auth responses never expose password data', () => {
  const app = createApp();
  const password = 'password123';

  beforeEach(resetDb);

  async function expectNoPasswordData(responses: request.Response[]) {
    const stored = await prisma.user.findMany();
    expect(stored.length).toBeGreaterThan(0);

    for (const response of responses) {
      const raw = JSON.stringify(response.body) + JSON.stringify(response.headers);
      expect(raw).not.toMatch(/passwordHash/i);
      expect(raw).not.toContain(password);
      for (const user of stored) {
        expect(raw).not.toContain(user.passwordHash);
      }
    }
  }

  it('register: success and duplicate responses', async () => {
    const body = { name: 'Alice', email: 'alice@example.com', password };

    const created = await request(app).post('/api/auth/register').send(body);
    const duplicate = await request(app).post('/api/auth/register').send(body);

    expect(created.status).toBe(201);
    expect(duplicate.status).toBe(409);
    await expectNoPasswordData([created, duplicate]);
  });

  it('register: validation failure responses', async () => {
    await createUser({ email: 'alice@example.com', password });

    const invalid = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'short' });

    expect(invalid.status).toBe(400);
    await expectNoPasswordData([invalid]);
  });

  it('login: success and failure responses', async () => {
    await createUser({ email: 'alice@example.com', password });

    const success = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password });
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password });

    expect(success.status).toBe(200);
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    // The JWT payload is base64, so it is checked separately for the hash too.
    const [, payload] = success.body.token.split('.');
    expect(Buffer.from(payload, 'base64url').toString()).not.toMatch(/passwordHash/i);
    await expectNoPasswordData([success, wrongPassword, unknownEmail]);
  });
});
