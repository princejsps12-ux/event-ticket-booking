import { RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/AppError';
import { formatZodIssues } from '../lib/formatZodIssues';

/** Validates req.body against a zod schema and replaces it with the parsed (stripped) value. */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new ValidationError(formatZodIssues(result.error)));
      return;
    }
    req.body = result.data;
    next();
  };
}
