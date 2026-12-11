import { ApiError } from './ApiError';
import type { SlowRequestMonitor } from './slowRequestMonitor';

export interface HttpClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  /** Called when a request that carried a token is rejected with 401 (the session is over). */
  onUnauthorized: () => void;
  /** Told about every request, so the UI can react when one is slow. */
  monitor?: SlowRequestMonitor;
}

export type QueryParams = Record<string, string | undefined>;

export interface HttpClient {
  get<T>(path: string, query?: QueryParams): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
  delete(path: string): Promise<void>;
}

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const NETWORK_MESSAGE = "Can't reach the server. Check your connection and try again.";

/** The backend always answers errors as { error: { code, message } }. */
async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'error' in body) {
      const { code, message } = (body as { error: { code?: unknown; message?: unknown } }).error;
      if (typeof code === 'string' && typeof message === 'string') {
        return new ApiError(response.status, code, message);
      }
    }
  } catch {
    // Not JSON (a proxy's HTML error page, say): fall through to the generic error.
  }
  return new ApiError(response.status, 'UNEXPECTED_RESPONSE', GENERIC_MESSAGE);
}

export function createHttpClient({
  baseUrl,
  getToken,
  onUnauthorized,
  monitor,
}: HttpClientConfig): HttpClient {
  const root = baseUrl.replace(/\/+$/, '');

  async function request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    options: { query?: QueryParams; body?: unknown } = {},
  ): Promise<T> {
    const url = new URL(`${root}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, value);
    }

    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';

    let response: Response;
    try {
      const pending = fetch(url, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
      response = await (monitor ? monitor.track(pending) : pending);
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE);
    }

    if (!response.ok) {
      const error = await toApiError(response);
      // A 401 with no token is just a failed login, not an expired session.
      if (response.status === 401 && token) onUnauthorized();
      throw error;
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    get: (path, query) => request('GET', path, { query }),
    post: (path, body) => request('POST', path, { body }),
    put: (path, body) => request('PUT', path, { body }),
    delete: (path) => request<void>('DELETE', path),
  };
}
