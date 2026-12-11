import { NewUser, User } from '../domain/user';
import { PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import { Outcome } from './Outcome';
import { UserRepository } from './UserRepository';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(newUser: NewUser): Promise<Outcome<User, 'EMAIL_EXISTS'>> {
    try {
      return { ok: true, value: await this.prisma.user.create({ data: newUser }) };
    } catch (error) {
      // Relying on the DB unique index (not a read-then-write check) keeps this race-free.
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION)) {
        return { ok: false, reason: 'EMAIL_EXISTS' };
      }
      throw error;
    }
  }

  async updateAdminPasswordHash(
    email: string,
    passwordHash: string,
  ): Promise<Outcome<void, 'NOT_FOUND'>> {
    // One UPDATE that matches on email AND role: a USER with this email is never touched, even
    // if the caller's earlier lookup was stale.
    const { count } = await this.prisma.user.updateMany({
      where: { email, role: 'ADMIN' },
      data: { passwordHash },
    });
    return count === 0 ? { ok: false, reason: 'NOT_FOUND' } : { ok: true, value: undefined };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
