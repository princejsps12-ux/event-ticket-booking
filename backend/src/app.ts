import express, { Express } from 'express';
import { AppConfig, loadConfig } from './config/env';
import { buildContainer } from './container';
import { cors } from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';

export function createApp(config: AppConfig = loadConfig()): Express {
  const app = express();
  const container = buildContainer(config);

  // First, so it also answers preflights and decorates error responses.
  app.use(cors(config.corsOrigin));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(container.authController));

  // Order matters. The events router authenticates everything under /api/events, so a request
  // for /api/events/:id/book is checked here first, finds no match and falls through to the
  // booking router below, which authenticates it again (a second, cheap JWT check). That keeps
  // each router safe to mount on its own.
  app.use('/api/events', createEventRouter(container.eventController, container.tokenService));

  app.use('/api', createBookingRouter(container.bookingController, container.tokenService));

  // Last route: anything no router claimed. Must come before the error handler it feeds.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
