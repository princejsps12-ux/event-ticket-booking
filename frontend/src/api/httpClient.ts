/** Stub: behaviour comes in the green commit. */
export interface HttpClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
}

export type QueryParams = Record<string, string | undefined>;

export interface HttpClient {
  get<T>(path: string, query?: QueryParams): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export function createHttpClient(_config: HttpClientConfig): HttpClient {
  return {
    get: async <T>() => undefined as T,
    post: async <T>() => undefined as T,
  };
}
