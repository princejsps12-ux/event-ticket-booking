import 'dotenv/config';
import { loadConfig } from '../config/env';
import { prisma } from '../lib/prisma';
import { PrismaUserRepository } from '../repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from '../security/PasswordHasher';
import { seedAdmin } from '../seed/seedAdmin';

async function main(): Promise<void> {
  const config = loadConfig();
  const result = await seedAdmin({
    users: new PrismaUserRepository(prisma),
    passwordHasher: new BcryptPasswordHasher(config.bcryptCost),
  });
  console.log(
    result.created ? `Created admin ${result.email}` : `Admin ${result.email} already exists`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
