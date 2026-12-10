import { RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/AppError';
import { formatZodIssues } from '../lib/formatZodIssues';

/** Validates req.params against a zod schema; a malformed value is a 400, not a 404. */
export function validateParams(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(new ValidationError(formatZodIssues(result.error)));
      return;
    }
    next();
  };
}
