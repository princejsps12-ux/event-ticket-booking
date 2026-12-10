import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validateBody';
import { validateParams } from '../middleware/validateParams';
import { bookingIdParamsSchema, bookTicketsSchema } from '../schemas/bookingSchemas';
import { eventIdParamsSchema } from '../schemas/eventSchemas';
import { TokenService } from '../security/TokenService';

/** Mounted at /api: booking routes live under both /events/:id and /bookings. */
export function createBookingRouter(controller: BookingController, tokens: TokenService): Router {
  const router = Router();
  const requireLogin = authenticate(tokens);

  router.post(
    '/events/:id/book',
    requireLogin,
    validateParams(eventIdParamsSchema),
    validateBody(bookTicketsSchema),
    controller.book,
  );

  router.get('/bookings/me', requireLogin, controller.listForUser);

  router.post(
    '/bookings/:id/cancel',
    requireLogin,
    validateParams(bookingIdParamsSchema),
    controller.cancel,
  );

  return router;
}
