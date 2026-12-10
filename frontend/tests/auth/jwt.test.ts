import { decodeToken, isExpired } from '@/auth/jwt';
import { makeToken } from '../helpers/token';

describe('decodeToken', () => {
  it('reads the user id, role and expiry from the payload', () => {
    const token = makeToken({ userId: 'u-1', role: 'ADMIN', exp: 1_800_000_000 });
    expect(decodeToken(token)).toEqual({
      userId: 'u-1',
      role: 'ADMIN',
      expiresAt: 1_800_000_000_000,
    });
  });

  it('handles base64url characters (- and _) and missing padding', () => {
    // "???>>>" encodes to "Pz8_Pj4-" in base64url (and "Pz8/Pj4+" in plain base64).
    const token = makeToken({ userId: '???>>>', role: 'USER' });
    expect(decodeToken(token)?.userId).toBe('???>>>');
  });

  it('gives a null expiry when the token has none', () => {
    expect(decodeToken(makeToken({ userId: 'u-1', role: 'USER' }))?.expiresAt).toBeNull();
  });

  it.each([
    ['not three parts', 'abc.def'],
    ['not base64 JSON', 'aaa.@@@.ccc'],
    ['an empty string', ''],
    ['a payload that is not an object', makeToken({}).replace(/\.[^.]+\./, '.WyJhIl0.')],
    ['an unknown role', makeToken({ userId: 'u-1', role: 'SUPERUSER' })],
    ['no user id', makeToken({ role: 'USER' })],
    ['a non-numeric expiry', makeToken({ userId: 'u-1', role: 'USER', exp: 'soon' })],
  ])('returns null for %s', (_name, token) => {
    expect(decodeToken(token)).toBeNull();
  });
});

describe('isExpired', () => {
  const claims = { userId: 'u-1', role: 'USER' as const };

  it('is true at and after the expiry instant', () => {
    expect(isExpired({ ...claims, expiresAt: 1000 }, 1000)).toBe(true);
    expect(isExpired({ ...claims, expiresAt: 1000 }, 2000)).toBe(true);
  });

  it('is false before the expiry, and when there is no expiry', () => {
    expect(isExpired({ ...claims, expiresAt: 1000 }, 999)).toBe(false);
    expect(isExpired({ ...claims, expiresAt: null }, 9_999_999)).toBe(false);
  });
});
