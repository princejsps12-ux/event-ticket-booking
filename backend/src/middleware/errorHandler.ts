import { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/AppError';

interface ClientError {
  status: number;
  code: string;
  message: string;
}

/**
 * Failures of body-parser (express.json) that happen before any route runs. They carry a `type`
 * and are the client's mistake, so each gets a stable code instead of the generic 500.
 */
const BODY_PARSER_ERRORS: Record<string, ClientError> = {
  'entity.parse.failed': {
    status: 400,
    code: 'INVALID_JSON',
    message: 'Request body is not valid JSON',
  },
  'entity.too.large': {
    status: 413,
    code: 'PAYLOAD_TOO_LARGE',
    message: 'Request body is too large',
  },
  'charset.unsupported': {
    status: 415,
    code: 'UNSUPPORTED_CHARSET',
    message: 'Request body must be UTF-8 encoded',
  },
  'encoding.unsupported': {
    status: 415,
    code: 'UNSUPPORTED_ENCODING',
    message: 'Request body uses an unsupported Content-Encoding',
  },
};

/** The single place that turns any thrown error into { error: { code, message } }. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  const type = (err as { type?: unknown } | null)?.type;
  if (typeof type === 'string' && Object.hasOwn(BODY_PARSER_ERRORS, type)) {
    const { status, code, message } = BODY_PARSER_ERRORS[type];
    res.status(status).json({ error: { code, message } });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
};
