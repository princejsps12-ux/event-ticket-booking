import { z } from 'zod';

const envSchema = z.object({
  JWT_SECRET: z.string().min(16, 'must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(10),
});

export interface AppConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptCost: number;
}

/** Validates the environment once, so a bad deployment fails at boot, not at first login. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration - ${details}`);
  }

  return {
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
    bcryptCost: result.data.BCRYPT_COST,
  };
}
