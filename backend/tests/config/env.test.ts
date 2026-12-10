import { loadConfig } from '../../src/config/env';

const validEnv = { JWT_SECRET: 'a-secret-that-is-long-enough' };

describe('loadConfig', () => {
  it('reads auth settings from the environment', () => {
    const config = loadConfig({
      JWT_SECRET: 'a-secret-that-is-long-enough',
      JWT_EXPIRES_IN: '30m',
      BCRYPT_COST: '12',
    });

    expect(config).toEqual({
      jwtSecret: 'a-secret-that-is-long-enough',
      jwtExpiresIn: '30m',
      bcryptCost: 12,
    });
  });

  it('defaults to a 1h token expiry and bcrypt cost 10', () => {
    const config = loadConfig(validEnv);

    expect(config.jwtExpiresIn).toBe('1h');
    expect(config.bcryptCost).toBe(10);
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
