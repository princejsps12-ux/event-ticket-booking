import bcrypt from 'bcrypt';
import { prisma } from '../../src/lib/prisma';

export async function resetDb(): Promise<void> {
  await prisma.user.deleteMany();
}

interface CreateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: 'USER' | 'ADMIN';
}

export async function createUser({
  name = 'Test User',
  email = 'user@example.com',
  password = 'password123',
  role = 'USER',
}: CreateUserInput = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  return prisma.user.create({ data: { name, email, passwordHash, role } });
}
