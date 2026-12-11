import 'dotenv/config';
import { loadConfig } from '../config/env';
import { prisma } from '../lib/prisma';
import { PrismaUserRepository } from '../repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from '../security/PasswordHasher';
import { seedAdmin } from './seedAdmin';

// Throwaway credentials for reviewers, published in the README on purpose. They guard a demo
// database holding only demo data; the real admin comes from the ADMIN_* variables.
const DEMO_ADMIN_ENV = {
  ADMIN_NAME: 'Demo Admin',
  ADMIN_EMAIL: 'demo-admin@boxoffice.dev',
  ADMIN_PASSWORD: 'demo-admin-2026',
};

async function main(): Promise<void> {
  const config = loadConfig();
  const result = await seedAdmin(
    {
      users: new PrismaUserRepository(prisma),
      passwordHasher: new BcryptPasswordHasher(config.bcryptCost),
    },
    DEMO_ADMIN_ENV,
  );
  console.log(
    result.created ? `Created demo admin ${result.email}` : `Demo admin ${result.email} exists`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
