import express, { Express } from 'express';
import { buildContainer } from './container';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';

export function createApp(): Express {
  const app = express();
  const container = buildContainer();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(container.authController));

  app.use('/api/events', createEventRouter(container.eventController, container.tokenService));

  app.use('/api', createBookingRouter(container.bookingController, container.tokenService));

  // Last route: anything no router claimed. Must come before the error handler it feeds.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
