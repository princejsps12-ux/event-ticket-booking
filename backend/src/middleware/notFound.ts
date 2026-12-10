import { RequestHandler } from 'express';
import { RouteNotFoundError } from '../errors/AppError';

/** Catches every request no route handled and hands it to the shared error handler as a 404. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new RouteNotFoundError());
};
