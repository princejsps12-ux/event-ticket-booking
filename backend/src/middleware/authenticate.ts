import { RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { TokenService } from '../security/TokenService';

const BEARER_PREFIX = 'Bearer ';

/** Requires a valid "Authorization: Bearer <jwt>" header and sets req.user. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header) {
      next(new UnauthorizedError());
      return;
    }

    const token = header.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() : '';
    if (!token) {
      next(new UnauthorizedError('Invalid or expired token'));
      return;
    }

    try {
      req.user = tokens.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
