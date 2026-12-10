import { Router } from 'express';
import { EventController } from '../controllers/EventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateBody } from '../middleware/validateBody';
import { validateParams } from '../middleware/validateParams';
import { validateQuery } from '../middleware/validateQuery';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamsSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../schemas/eventSchemas';
import { TokenService } from '../security/TokenService';

export function createEventRouter(controller: EventController, tokens: TokenService): Router {
  const router = Router();

  // Nothing under /api/events is public, so authentication guards the whole router.
  router.use(authenticate(tokens));

  router.get('/', controller.listUpcoming);
  router.get('/search', validateQuery(searchEventsSchema), controller.search);

  router.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
  router.put(
    '/:id',
    requireAdmin,
    validateParams(eventIdParamsSchema),
    validateBody(updateEventSchema),
    controller.update,
  );
  router.delete('/:id', requireAdmin, validateParams(eventIdParamsSchema), controller.delete);
  router.post(
    '/:id/add-seats',
    requireAdmin,
    validateParams(eventIdParamsSchema),
    validateBody(addSeatsSchema),
    controller.addSeats,
  );

  return router;
}
