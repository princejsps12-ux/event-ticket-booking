import 'dotenv/config';
import { prisma } from '../lib/prisma';
import { PrismaEventRepository } from '../repositories/PrismaEventRepository';
import { seedDemoEvents } from './seedDemoEvents';

async function main(): Promise<void> {
  const { created, rescheduled } = await seedDemoEvents({
    events: new PrismaEventRepository(prisma),
  });
  console.log(`Demo events: ${created} created, ${rescheduled} rescheduled`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
