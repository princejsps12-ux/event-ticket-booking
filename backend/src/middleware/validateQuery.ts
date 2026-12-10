import { RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/AppError';
import { formatZodIssues } from '../lib/formatZodIssues';

/**
 * Validates req.query against a zod schema and exposes the parsed value as res.locals.query.
 * (Express 5 makes req.query read-only, so unlike the body it cannot be replaced in place.)
 */
export function validateQuery(schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(new ValidationError(formatZodIssues(result.error)));
      return;
    }
    res.locals.query = result.data;
    next();
  };
}
