import jwt, { SignOptions } from 'jsonwebtoken';
import { isRole, Role } from '../domain/user';
import { UnauthorizedError } from '../errors/AppError';

export interface TokenPayload {
  userId: string;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Returns the payload of a valid token, or throws UnauthorizedError. */
  verify(token: string): TokenPayload;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign({ userId, role }: TokenPayload): string {
    return jwt.sign({ userId, role }, this.secret, {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenPayload {
    // Every way a token can be wrong (bad signature, expired, odd payload) must look the same to
    // the caller, so the checks below throw freely and one catch turns them all into a 401.
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof payload === 'string') throw new Error('unexpected payload');

      const { userId, role } = payload;
      if (typeof userId !== 'string' || !isRole(role)) {
        throw new Error('payload missing userId or role');
      }
      return { userId, role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
