/** Stub: behaviour comes in the green commit. */
import type { Role } from '@/api/types';

export interface TokenClaims {
  userId: string;
  role: Role;
  /** Epoch milliseconds, or null when the token carries no expiry. */
  expiresAt: number | null;
}

export function decodeToken(_token: string): TokenClaims | null {
  return null;
}

export function isExpired(_claims: TokenClaims, _now: number): boolean {
  return false;
}
