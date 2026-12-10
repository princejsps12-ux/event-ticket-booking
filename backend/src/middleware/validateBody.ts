import { RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/AppError';

/** Validates req.body against a zod schema and replaces it with the parsed (stripped) value. */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues
        .map((issue) =>
          issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
        )
        .join('; ');
      next(new ValidationError(message));
      return;
    }
    req.body = result.data;
    next();
  };
}
