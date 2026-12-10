export type Role = 'USER' | 'ADMIN';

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
