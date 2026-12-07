/**
 * Fetch API client managing in-memory JWT access tokens, HTTP-only cookie credentials,
 * and automatic single-flight refresh on 401 responses.
 */
import type { ApiErrorResponse, ApiSuccessResponse, AuthResponseData } from '../types/auth';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  '/api';

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponseData | null> | null = null;

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const body = (await response.json()) as Partial<ApiErrorResponse>;
    if (body?.error?.message) {
      return new ApiClientError(
        body.error.message,
        response.status,
        body.error.code ?? 'API_ERROR',
        body.error.details
      );
    }
  } catch {
    // Non-JSON error response
  }

  return new ApiClientError(
    `Request failed with status ${response.status}.`,
    response.status,
    'HTTP_ERROR'
  );
}

export async function refreshAccessToken(): Promise<AuthResponseData | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        setAccessToken(null);
        return null;
      }

      const payload = (await response.json()) as ApiSuccessResponse<AuthResponseData>;
      setAccessToken(payload.data.accessToken);
      return payload.data;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, skipAuthRefresh = false, ...rest } = options;

  const makeRequest = async (): Promise<Response> => {
    const mergedHeaders = new Headers(headers);
    if (body !== undefined && !mergedHeaders.has('Content-Type')) {
      mergedHeaders.set('Content-Type', 'application/json');
    }
    if (accessToken) {
      mergedHeaders.set('Authorization', `Bearer ${accessToken}`);
    }

    return fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: mergedHeaders,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let response = await makeRequest();

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/logout')
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await makeRequest();
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const payload = (await response.json()) as ApiSuccessResponse<T>;
  return payload.data;
}
