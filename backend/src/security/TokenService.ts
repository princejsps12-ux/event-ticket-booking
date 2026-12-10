import jwt, { SignOptions } from 'jsonwebtoken';
import { Role } from '../domain/user';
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

const ROLES: readonly string[] = ['USER', 'ADMIN'];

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
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof payload === 'string') throw new Error('unexpected payload');

      const { userId, role } = payload;
      if (typeof userId !== 'string' || !ROLES.includes(role)) {
        throw new Error('payload missing userId or role');
      }
      return { userId, role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
