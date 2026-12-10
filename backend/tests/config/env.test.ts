import { loadConfig } from '../../src/config/env';

const validEnv = { JWT_SECRET: 'a-secret-that-is-long-enough' };

describe('loadConfig', () => {
  it('reads auth settings from the environment', () => {
    const config = loadConfig({
      JWT_SECRET: 'a-secret-that-is-long-enough',
      JWT_EXPIRES_IN: '30m',
      BCRYPT_COST: '12',
      CORS_ORIGIN: 'https://tickets.example.com',
    });

    expect(config).toEqual({
      jwtSecret: 'a-secret-that-is-long-enough',
      jwtExpiresIn: '30m',
      bcryptCost: 12,
      corsOrigin: 'https://tickets.example.com',
    });
  });

  it('defaults to a 1h token expiry and bcrypt cost 10', () => {
    const config = loadConfig(validEnv);

    expect(config.jwtExpiresIn).toBe('1h');
    expect(config.bcryptCost).toBe(10);
  });

  describe('CORS_ORIGIN', () => {
    it("defaults to the Vite dev server's origin", () => {
      expect(loadConfig(validEnv).corsOrigin).toBe('http://localhost:5173');
    });

    it('accepts an origin with a port', () => {
      expect(loadConfig({ ...validEnv, CORS_ORIGIN: 'http://localhost:4000' }).corsOrigin).toBe(
        'http://localhost:4000',
      );
    });

    // A browser sends its Origin without a path or trailing slash, so such a value could never
    // match. Failing at boot beats a frontend that mysteriously cannot call the API.
    it.each(['http://localhost:5173/', 'https://tickets.example.com/app', 'not a url', '*'])(
      'fails fast when it is not a bare origin: %s',
      (value) => {
        expect(() => loadConfig({ ...validEnv, CORS_ORIGIN: value })).toThrow(/CORS_ORIGIN/);
      },
    );
  });

  it('fails fast when JWT_SECRET is missing', () => {
    expect(() => loadConfig({})).toThrow(/JWT_SECRET/);
  });

  it('fails fast when JWT_SECRET is too short', () => {
    expect(() => loadConfig({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('fails fast when BCRYPT_COST is not a number', () => {
    expect(() => loadConfig({ ...validEnv, BCRYPT_COST: 'fast' })).toThrow(/BCRYPT_COST/);
  });
});
