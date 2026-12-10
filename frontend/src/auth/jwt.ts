import { ROLES, type Role } from '@/api/types';

export interface TokenClaims {
  userId: string;
  role: Role;
  /** Epoch milliseconds, or null when the token carries no expiry. */
  expiresAt: number | null;
}

function isRole(value: unknown): value is Role {
  return ROLES.some((role) => role === value);
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/**
 * Reads the claims out of a JWT WITHOUT verifying the signature. That is fine here: the claims
 * only decide what the UI shows (and when to drop a stale token). The server verifies every
 * request, so a forged token gains nothing. Anything unexpected returns null.
 */
export function decodeToken(token: string): TokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const payload: unknown = JSON.parse(decodeBase64Url(parts[1] ?? ''));
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;

    const { userId, role, exp } = payload as Record<string, unknown>;
    if (typeof userId !== 'string' || userId === '' || !isRole(role)) return null;
    if (exp !== undefined && typeof exp !== 'number') return null;

    return { userId, role, expiresAt: exp === undefined ? null : exp * 1000 };
  } catch {
    return null;
  }
}

export function isExpired(claims: TokenClaims, now: number): boolean {
  return claims.expiresAt !== null && claims.expiresAt <= now;
}
