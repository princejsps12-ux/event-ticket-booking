import express from 'express';
import request from 'supertest';
import { AppError } from '../../src/errors/AppError';
import { errorHandler } from '../../src/middleware/errorHandler';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.get('/app-error', () => {
    throw new AppError(418, 'TEAPOT', 'I am a teapot');
  });
  app.get('/unexpected', () => {
    throw new Error('connection string postgres://user:secret@db');
  });
  app.post('/echo', (req, res) => {
    res.json(req.body);
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('formats an AppError as { error: { code, message } } with its status', async () => {
    const response = await request(buildApp()).get('/app-error');

    expect(response.status).toBe(418);
    expect(response.body).toEqual({ error: { code: 'TEAPOT', message: 'I am a teapot' } });
  });

  it('hides the details of unexpected errors behind a generic 500', async () => {
    const response = await request(buildApp()).get('/unexpected');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
    expect(JSON.stringify(response.body)).not.toContain('secret');
  });

  it('turns malformed JSON into a 400 INVALID_JSON error', async () => {
    const response = await request(buildApp())
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    });
  });
});
