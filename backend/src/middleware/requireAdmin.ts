import { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';

/** Must run after authenticate. With no user attached it denies by default (401). */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }
  if (req.user.role !== 'ADMIN') {
    next(new ForbiddenError());
    return;
  }
  next();
};
