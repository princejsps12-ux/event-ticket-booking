import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { authenticate } from '../middleware/authenticate';
import { TokenService } from '../security/TokenService';

/** Mounted at /api: booking routes live under both /events/:id and /bookings. */
export function createBookingRouter(controller: BookingController, tokens: TokenService): Router {
  const router = Router();
  const requireLogin = authenticate(tokens);

  router.post('/events/:id/book', requireLogin, controller.book);

  return router;
}
