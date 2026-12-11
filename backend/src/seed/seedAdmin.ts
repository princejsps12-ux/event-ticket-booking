import { z } from 'zod';
import { formatZodIssues } from '../lib/formatZodIssues';
import { UserRepository } from '../repositories/UserRepository';
import { PasswordHasher } from '../security/PasswordHasher';

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).default('Admin'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  ADMIN_PASSWORD: z.string().min(8),
});

export interface SeedAdminDeps {
  users: UserRepository;
  passwordHasher: PasswordHasher;
}

export interface SeedAdminResult {
  created: boolean;
  /** An existing admin's password hash was replaced because ADMIN_PASSWORD no longer matched. */
  passwordUpdated: boolean;
  email: string;
}

/**
 * Creates the admin account from ADMIN_* env values. Admins are never created through the
 * API, so this is the only way to get one. Safe to run repeatedly. If the account exists and
 * ADMIN_PASSWORD no longer matches its stored hash, the hash is replaced, so changing the
 * variable and redeploying rotates the password. Only the ADMIN with ADMIN_EMAIL is ever
 * touched; an existing non-admin with that email is refused, never promoted or changed.
 */
export async function seedAdmin(
  { users, passwordHasher }: SeedAdminDeps,
  env: Record<string, string | undefined> = process.env,
): Promise<SeedAdminResult> {
  const parsed = adminEnvSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid admin seed configuration - ${formatZodIssues(parsed.error)}`);
  }
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = parsed.data;

  const existing = await users.findByEmail(email);
  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new Error(`User ${email} already exists and is not an ADMIN; refusing to promote it`);
    }
    // Rotation: the env value is the source of truth for the admin's password. A matching hash
    // is left alone, so ordinary redeploys do not churn the row.
    if (await passwordHasher.compare(password, existing.passwordHash)) {
      return { created: false, passwordUpdated: false, email };
    }
    const updated = await users.updateAdminPasswordHash(email, await passwordHasher.hash(password));
    if (!updated.ok) {
      // Removed or demoted by hand after our lookup. Do not guess; the next run will see why.
      throw new Error(`Admin ${email} disappeared or stopped being an ADMIN; run it again`);
    }
    return { created: false, passwordUpdated: true, email };
  }

  const passwordHash = await passwordHasher.hash(password);
  const created = await users.create({ name, email, passwordHash, role: 'ADMIN' });
  if (!created.ok) {
    // Another seed run inserted it after our lookup. Do not guess whether it is an ADMIN.
    throw new Error(`User ${email} already exists (created by another run); run the seed again`);
  }
  return { created: true, passwordUpdated: false, email };
}
