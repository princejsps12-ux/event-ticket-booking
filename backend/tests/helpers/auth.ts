import { JwtTokenService } from '../../src/security/TokenService';

const tokens = new JwtTokenService(process.env.JWT_SECRET as string, '1h');

/** A valid bearer header for a given role. authenticate only checks the signature, not the DB. */
export function bearer(role: 'USER' | 'ADMIN'): string {
  return `Bearer ${tokens.sign({ userId: `${role.toLowerCase()}-1`, role })}`;
}
