import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8, 'password must be at least 8 characters'),
});
