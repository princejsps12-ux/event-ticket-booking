import { RequestHandler, Router } from 'express';
import { AppError } from '../errors/AppError';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { TokenService } from '../security/TokenService';

// Temporary: replaced route by route as each behaviour lands, test first.
const notImplemented: RequestHandler = (_req, _res, next) => {
  next(new AppError(501, 'NOT_IMPLEMENTED', 'Not implemented yet'));
};

export function createEventRouter(tokens: TokenService): Router {
  const router = Router();

  // Nothing under /api/events is public, so authentication guards the whole router.
  router.use(authenticate(tokens));

  router.get('/', notImplemented);
  router.get('/search', notImplemented);

  router.post('/', requireAdmin, notImplemented);
  router.put('/:id', requireAdmin, notImplemented);
  router.delete('/:id', requireAdmin, notImplemented);
  router.post('/:id/add-seats', requireAdmin, notImplemented);

  return router;
}
