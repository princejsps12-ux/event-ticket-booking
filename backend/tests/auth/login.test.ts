import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createUser, resetDb } from '../helpers/db';

interface TokenPayload extends jwt.JwtPayload {
  userId: string;
  role: string;
}

function decode(token: string): TokenPayload {
  return jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
}

describe('POST /api/auth/login success', () => {
  const app = createApp();

  beforeEach(resetDb);

  it('returns a signed JWT carrying userId and role', async () => {
    const user = await createUser({ email: 'alice@example.com', password: 'password123' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'password123' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ token: expect.any(String) });
    const payload = decode(response.body.token);
    expect(payload.userId).toBe(user.id);
    expect(payload.role).toBe('USER');
  });

  it('puts the ADMIN role in the token for an admin user', async () => {
    await createUser({ email: 'root@example.com', password: 'password123', role: 'ADMIN' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'root@example.com', password: 'password123' });

    expect(decode(response.body.token).role).toBe('ADMIN');
  });

  it('expires the token after JWT_EXPIRES_IN', async () => {
    await createUser({ email: 'alice@example.com', password: 'password123' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'password123' });

    const { iat, exp } = decode(response.body.token);
    expect((exp as number) - (iat as number)).toBe(60 * 60); // JWT_EXPIRES_IN=1h in tests
  });

  it('matches the email case-insensitively', async () => {
    await createUser({ email: 'alice@example.com', password: 'password123' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ALICE@Example.com', password: 'password123' });

    expect(response.status).toBe(200);
  });
});
