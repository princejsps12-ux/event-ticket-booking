import { AppConfig, loadConfig } from './config/env';
import { AuthController } from './controllers/AuthController';
import { EventController } from './controllers/EventController';
import { prisma } from './lib/prisma';
import { PrismaEventRepository } from './repositories/PrismaEventRepository';
import { PrismaUserRepository } from './repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from './security/PasswordHasher';
import { JwtTokenService } from './security/TokenService';
import { AuthService } from './services/AuthService';
import { EventService } from './services/EventService';

/** Composition root: the only place concrete classes are wired together. */
export function buildContainer(config: AppConfig = loadConfig()) {
  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(userRepository, passwordHasher, tokenService);

  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository);

  return {
    authController: new AuthController(authService),
    eventController: new EventController(eventService),
    tokenService,
  };
}
