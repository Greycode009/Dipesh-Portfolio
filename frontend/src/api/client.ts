const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

/** Absolute URL for endpoints reached outside `request`, such as EventSource. */
export const apiUrl = (path: string) => `${BASE_URL}${path}`;

const TOKEN_KEY = 'admin_token';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // A session that cannot be remembered still works until reload.
  }
}

const expiryListeners = new Set<() => void>();

/** Runs when the API rejects the stored token. Returns an unsubscribe. */
export function onSessionExpired(listener: () => void): () => void {
  expiryListeners.add(listener);
  return () => {
    expiryListeners.delete(listener);
  };
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Sent as JSON, unless it is a file. */
  body?: unknown;
  /** Send the admin token. Public reads do not need it. */
  auth?: boolean;
  /**
   * Leave the session alone on a 401. For calls where that status can mean
   * something else, such as a mistyped current password.
   */
  keepSessionOn401?: boolean;
}

export async function request<T>(
  path: string,
  { method = 'GET', body, auth = false, keepSessionOn401 = false }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const isFile = body instanceof Blob;
  if (body !== undefined) {
    headers['Content-Type'] = isFile ? body.type : 'application/json';
  }

  if (auth) {
    const token = getToken();
    if (!token) throw new ApiError(401, 'Not signed in');
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined || isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the API. Is the server running?');
  }

  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    // An expired token should not leave the admin UI in a half-signed-in state.
    if (response.status === 401 && auth && !keepSessionOn401) {
      setToken(null);
      expiryListeners.forEach((listener) => listener());
    }
    throw new ApiError(
      response.status,
      payload?.error ?? `Request failed with ${response.status}`,
      payload?.details,
    );
  }

  return payload as T;
}
