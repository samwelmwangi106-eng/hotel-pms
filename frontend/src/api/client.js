/**
 * Fetch API client managing in-memory JWT access tokens, HTTP-only cookie credentials,
 * and automatic single-flight refresh on 401 responses.
 */
const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '') || '/api';

let accessToken = null;
let refreshPromise = null;

export class ApiClientError extends Error {
  constructor(message, status, code = 'API_ERROR', details = undefined) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function parseErrorResponse(response) {
  try {
    const body = await response.json();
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

export async function refreshAccessToken() {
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

      const payload = await response.json();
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

export async function apiRequest(path, options = {}) {
  const { body, headers, skipAuthRefresh = false, ...rest } = options;

  const makeRequest = async () => {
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

  const payload = await response.json();
  return payload.data;
}
