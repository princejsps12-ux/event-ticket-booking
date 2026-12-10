import express, { Express } from 'express';
import { buildContainer } from './container';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './routes/authRoutes';

export function createApp(): Express {
  const app = express();
  const container = buildContainer();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(container.authController));

  app.use(errorHandler);

  return app;
}
