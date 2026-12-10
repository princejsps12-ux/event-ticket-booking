import { RequestHandler } from 'express';

const ALLOWED_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const ALLOWED_HEADERS = 'Authorization, Content-Type';
const PREFLIGHT_MAX_AGE_SECONDS = '600';

/**
 * Lets browsers call the API from exactly one frontend origin. Written by hand because it is a
 * single origin and a handful of headers, so a dependency would add more than it saves. There is
 * no Allow-Credentials: auth is a bearer header, never a cookie.
 *
 * It must run before authenticate, so a preflight (which cannot carry a token) is never a 401 and
 * error responses carry the header too, which lets the frontend read them.
 */
export function cors(allowedOrigin: string): RequestHandler {
  return (req, res, next) => {
    // The answer depends on the caller's Origin, so caches must not share it across origins.
    res.vary('Origin');
    const allowed = req.headers.origin === allowedOrigin;
    if (allowed) res.setHeader('Access-Control-Allow-Origin', allowedOrigin);

    const isPreflight = req.method === 'OPTIONS' && req.headers['access-control-request-method'];
    if (!isPreflight) {
      next();
      return;
    }

    // A refused origin still gets an empty 204, just without permission headers: the browser
    // is what blocks the real request.
    if (allowed) {
      res.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);
      res.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
      res.setHeader('Access-Control-Max-Age', PREFLIGHT_MAX_AGE_SECONDS);
    }
    res.status(204).end();
  };
}
