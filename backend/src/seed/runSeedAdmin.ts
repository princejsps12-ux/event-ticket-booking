import 'dotenv/config';
import { loadConfig } from '../config/env';
import { prisma } from '../lib/prisma';
import { PrismaUserRepository } from '../repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from '../security/PasswordHasher';
import { seedAdmin } from './seedAdmin';

async function main(): Promise<void> {
  const config = loadConfig();
  const result = await seedAdmin({
    users: new PrismaUserRepository(prisma),
    passwordHasher: new BcryptPasswordHasher(config.bcryptCost),
  });
  if (result.created) console.log(`Created admin ${result.email}`);
  else if (result.passwordUpdated) console.log(`Updated the password of admin ${result.email}`);
  else console.log(`Admin ${result.email} already exists`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
