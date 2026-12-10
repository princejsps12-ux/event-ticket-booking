import { AppConfig, loadConfig } from './config/env';
import { AuthController } from './controllers/AuthController';
import { BookingController } from './controllers/BookingController';
import { EventController } from './controllers/EventController';
import { prisma } from './lib/prisma';
import { PrismaBookingRepository } from './repositories/PrismaBookingRepository';
import { PrismaEventRepository } from './repositories/PrismaEventRepository';
import { PrismaUserRepository } from './repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from './security/PasswordHasher';
import { JwtTokenService } from './security/TokenService';
import { AuthService } from './services/AuthService';
import { BookingService } from './services/BookingService';
import { EventService } from './services/EventService';

/** Composition root: the only place concrete classes are wired together. */
export function buildContainer(config: AppConfig = loadConfig()) {
  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(userRepository, passwordHasher, tokenService);

  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository);

  const bookingRepository = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  return {
    authController: new AuthController(authService),
    eventController: new EventController(eventService),
    bookingController: new BookingController(bookingService),
    tokenService,
  };
}
