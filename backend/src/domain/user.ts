/**
 * The one TypeScript list of roles. The Prisma enum mirrors it; assigning a stored row to User
 * fails to compile if the two drift apart.
 */
export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return ROLES.some((role) => role === value);
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export type NewUser = Pick<User, 'name' | 'email' | 'passwordHash' | 'role'>;

/** What the outside world may see of a user. The password hash is excluded by type. */
export type PublicUser = Omit<User, 'passwordHash'>;

/** Whitelist, not blacklist: a column added later stays private until listed here. */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}
