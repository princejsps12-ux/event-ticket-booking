import { AppConfig, loadConfig } from './config/env';
import { AuthController } from './controllers/AuthController';
import { prisma } from './lib/prisma';
import { PrismaUserRepository } from './repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from './security/PasswordHasher';
import { JwtTokenService } from './security/TokenService';
import { AuthService } from './services/AuthService';

/** Composition root: the only place concrete classes are wired together. */
export function buildContainer(config: AppConfig = loadConfig()) {
  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(userRepository, passwordHasher, tokenService);

  return { authController: new AuthController(authService), tokenService };
}
