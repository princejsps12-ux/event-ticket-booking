import jwt, { SignOptions } from 'jsonwebtoken';
import { Role } from '../domain/user';

export interface TokenPayload {
  userId: string;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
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
}
