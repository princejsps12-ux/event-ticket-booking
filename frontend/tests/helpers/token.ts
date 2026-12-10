function base64url(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64url');
}

/** An unsigned look-alike JWT. The frontend only reads the payload, the server verifies it. */
export function makeToken(payload: Record<string, unknown>): string {
  return `${base64url('{"alg":"HS256","typ":"JWT"}')}.${base64url(JSON.stringify(payload))}.signature`;
}

/** A token for `role` that expires `expiresInSeconds` from `now` (default: an hour). */
export function makeSessionToken(
  role: 'USER' | 'ADMIN' = 'USER',
  { now = Date.now(), expiresInSeconds = 3600, userId = 'user-1' } = {},
): string {
  return makeToken({
    userId,
    role,
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + expiresInSeconds,
  });
}
