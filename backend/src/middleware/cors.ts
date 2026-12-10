import { RequestHandler } from 'express';

/** Placeholder: lets every request through untouched. The real behaviour follows its tests. */
export function cors(_allowedOrigin: string): RequestHandler {
  return (_req, _res, next) => next();
}
