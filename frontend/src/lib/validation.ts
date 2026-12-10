import { z } from 'zod';

/**
 * Same rules (and the same normalisation) as the backend's authSchemas, so a form the client
 * accepts is one the server accepts. The server stays the authority: its message is shown too.
 * Login deliberately has no length rule, because the backend's login has none.
 */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .pipe(z.email('Enter a valid email address'));

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email,
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

export type ValidationResult<T> =
  { success: true; data: T } | { success: false; errors: Partial<Record<keyof T, string>> };

function validate<T extends object>(schema: z.ZodType<T>, values: T): ValidationResult<T> {
  const result = schema.safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const errors: Partial<Record<keyof T, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof T;
    // Only the first message per field: one clear problem at a time.
    errors[field] ??= issue.message;
  }
  return { success: false, errors };
}

export function validateLogin(values: LoginValues): ValidationResult<LoginValues> {
  return validate(loginSchema, values);
}

export function validateRegister(values: RegisterValues): ValidationResult<RegisterValues> {
  return validate(registerSchema, values);
}
