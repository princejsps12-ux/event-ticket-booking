import type { HttpClient } from './httpClient';
import type { PublicUserDto } from './types';

export interface AuthApi {
  login(credentials: { email: string; password: string }): Promise<{ token: string }>;
  register(details: { name: string; email: string; password: string }): Promise<PublicUserDto>;
}

export function createAuthApi(http: HttpClient): AuthApi {
  return {
    login: (credentials) => http.post('/api/auth/login', credentials),
    register: (details) => http.post('/api/auth/register', details),
  };
}
