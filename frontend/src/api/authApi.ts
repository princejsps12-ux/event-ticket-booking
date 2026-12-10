/** Stub: behaviour comes in the green commit. */
import type { HttpClient } from './httpClient';
import type { PublicUserDto } from './types';

export interface AuthApi {
  login(credentials: { email: string; password: string }): Promise<{ token: string }>;
  register(details: { name: string; email: string; password: string }): Promise<PublicUserDto>;
}

export function createAuthApi(_http: HttpClient): AuthApi {
  return {
    login: async () => ({ token: '' }),
    register: async () => ({}) as PublicUserDto,
  };
}
