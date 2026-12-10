import { z } from 'zod';
import { formatZodIssues } from '../lib/formatZodIssues';

/** What a browser sends in its Origin header: scheme, host and optional port, nothing else. */
function isBareOrigin(value: string): boolean {
  try {
    return new URL(value).origin === value;
  } catch {
    return false;
  }
}

const envSchema = z.object({
  JWT_SECRET: z.string().min(16, 'must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(10),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173')
    .refine(
      isBareOrigin,
      'must be an origin like http://localhost:5173 (no path, no trailing slash)',
    ),
});

export interface AppConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptCost: number;
  /** The one frontend origin the browser may call the API from. */
  corsOrigin: string;
}

/** Validates the environment once, so a bad deployment fails at boot, not at first login. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid environment configuration - ${formatZodIssues(result.error)}`);
  }

  return {
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
    bcryptCost: result.data.BCRYPT_COST,
    corsOrigin: result.data.CORS_ORIGIN,
  };
}
