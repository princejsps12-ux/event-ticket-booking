import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/EventController';
import { AppError } from '../errors/AppError';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateBody } from '../middleware/validateBody';
import { validateParams } from '../middleware/validateParams';
import { validateQuery } from '../middleware/validateQuery';
import {
  createEventSchema,
  eventIdParamsSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../schemas/eventSchemas';
import { TokenService } from '../security/TokenService';

// Temporary: replaced route by route as each behaviour lands, test first.
const notImplemented: RequestHandler = (_req, _res, next) => {
  next(new AppError(501, 'NOT_IMPLEMENTED', 'Not implemented yet'));
};

export function createEventRouter(controller: EventController, tokens: TokenService): Router {
  const router = Router();

  // Nothing under /api/events is public, so authentication guards the whole router.
  router.use(authenticate(tokens));

  router.get('/', controller.list);
  router.get('/search', validateQuery(searchEventsSchema), controller.search);

  router.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
  router.put(
    '/:id',
    requireAdmin,
    validateParams(eventIdParamsSchema),
    validateBody(updateEventSchema),
    controller.update,
  );
  router.delete('/:id', requireAdmin, validateParams(eventIdParamsSchema), controller.remove);
  router.post('/:id/add-seats', requireAdmin, notImplemented);

  return router;
}
