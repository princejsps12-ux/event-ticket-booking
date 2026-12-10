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

  // body-parser rejects some requests before any route runs. These are the client's fault, so
  // they must be 4xx in the shared format, never the generic 500.
  describe('other body-parser failures', () => {
    it('turns a body over the size limit into 413 PAYLOAD_TOO_LARGE', async () => {
      const response = await request(buildApp())
        .post('/echo')
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ filler: 'x'.repeat(200_000) }));

      expect(response.status).toBe(413);
      expect(response.body).toEqual({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
      });
    });

    it('turns a charset other than UTF-8 into 415 UNSUPPORTED_CHARSET', async () => {
      const response = await request(buildApp())
        .post('/echo')
        .set('Content-Type', 'application/json; charset=iso-8859-1')
        .send('{"name":"x"}');

      expect(response.status).toBe(415);
      expect(response.body).toEqual({
        error: { code: 'UNSUPPORTED_CHARSET', message: 'Request body must be UTF-8 encoded' },
      });
    });

    it('turns an unknown Content-Encoding into 415 UNSUPPORTED_ENCODING', async () => {
      const response = await request(buildApp())
        .post('/echo')
        .set('Content-Type', 'application/json')
        .set('Content-Encoding', 'rot13')
        .send('{"name":"x"}');

      expect(response.status).toBe(415);
      expect(response.body).toEqual({
        error: {
          code: 'UNSUPPORTED_ENCODING',
          message: 'Request body uses an unsupported Content-Encoding',
        },
      });
    });

    it('does not log these client mistakes as server errors', async () => {
      await request(buildApp())
        .post('/echo')
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ filler: 'x'.repeat(200_000) }));

      expect(console.error).not.toHaveBeenCalled();
    });
  });
});
