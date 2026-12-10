import request from 'supertest';
import { createApp } from '../../src/app';
import { createUser, resetDb } from '../helpers/db';

const invalidCredentials = {
  error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
};

describe('POST /api/auth/login failures', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
    await createUser({ email: 'alice@example.com', password: 'password123' });
  });

  it('returns 401 for a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual(invalidCredentials);
  });

  it('returns 401 for an unknown email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual(invalidCredentials);
  });

  it('does not reveal whether the email or the password was wrong', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-password' });

    expect(unknownEmail.status).toBe(wrongPassword.status);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ['an empty body', {}],
    ['a missing email', { password: 'password123' }],
    ['a missing password', { email: 'alice@example.com' }],
    ['a non-string password', { email: 'alice@example.com', password: 123 }],
  ])('rejects %s with 400 VALIDATION_ERROR', async (_label, body) => {
    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
