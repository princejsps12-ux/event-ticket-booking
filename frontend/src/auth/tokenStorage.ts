export const TOKEN_STORAGE_KEY = 'box-office.token';

/** Where the session token lives between page loads. A seam so it can be swapped or faked. */
export interface TokenStorage {
  get(): string | null;
  set(token: string): void;
  clear(): void;
}

export const browserTokenStorage: TokenStorage = {
  get: () => localStorage.getItem(TOKEN_STORAGE_KEY),
  set: (token) => localStorage.setItem(TOKEN_STORAGE_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_STORAGE_KEY),
};
