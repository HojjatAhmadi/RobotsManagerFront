type TokenPair = {
  access: string;
  refresh: string;
};

class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const API_ROOT = `${API_BASE_URL}/api`;
let refreshInFlight: { refresh: string; promise: Promise<TokenPair> } | null = null;

async function responseError(response: Response, fallback: string): Promise<ApiError> {
  const data: unknown = await response.json().catch(() => null);
  const detail = typeof data === 'object' && data !== null && 'detail' in data
    ? data.detail
    : null;
  return new ApiError(typeof detail === 'string' ? detail : fallback, response.status);
}

function getStoredTokens(): { access: string | null; refresh: string | null } {
  return {
    access: localStorage.getItem('auth_access'),
    refresh: localStorage.getItem('auth_refresh'),
  };
}

function storeTokens(tokens: TokenPair): void {
  localStorage.setItem('auth_access', tokens.access);
  localStorage.setItem('auth_refresh', tokens.refresh);
}

function clearTokens(): void {
  localStorage.removeItem('auth_access');
  localStorage.removeItem('auth_refresh');
}

function storedTokenPair(tokens: { access: string | null; refresh: string | null }): TokenPair | null {
  if (tokens.access && tokens.refresh) {
    return { access: tokens.access, refresh: tokens.refresh };
  }
  return null;
}

async function refreshToken(refresh: string): Promise<TokenPair> {
  if (refreshInFlight) {
    return refreshInFlight.promise;
  }

  const current = getStoredTokens();
  const currentPair = storedTokenPair(current);
  if (currentPair && current.refresh !== refresh) {
    return currentPair;
  }

  const operation = (async (): Promise<TokenPair> => {
    const response = await fetch(`${API_ROOT}/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });

    const latest = getStoredTokens();
    const latestPair = storedTokenPair(latest);
    if (!response.ok) {
      const error = await responseError(response, 'Token refresh failed');
      if (response.status === 401) {
        const currentAtFailure = getStoredTokens();
        const currentPairAtFailure = storedTokenPair(currentAtFailure);
        if (currentAtFailure.refresh === refresh) {
          clearTokens();
        } else if (currentPairAtFailure) {
          return currentPairAtFailure;
        }
      }
      throw error;
    }

    if (latestPair && latest.refresh !== refresh) {
      return latestPair;
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      if (getStoredTokens().refresh === refresh) {
        clearTokens();
      }
      throw new Error('Invalid token refresh response');
    }
    if (
      typeof data !== 'object'
      || data === null
      || !('access' in data)
      || typeof data.access !== 'string'
      || !('refresh' in data)
      || typeof data.refresh !== 'string'
    ) {
      if (getStoredTokens().refresh === refresh) {
        clearTokens();
      }
      throw new Error('Invalid token refresh response');
    }

    const currentAfterParse = getStoredTokens();
    const currentPairAfterParse = storedTokenPair(currentAfterParse);
    if (currentPairAfterParse && currentAfterParse.refresh !== refresh) {
      return currentPairAfterParse;
    }

    const tokens = { access: data.access, refresh: data.refresh };
    storeTokens(tokens);
    return tokens;
  })();

  refreshInFlight = { refresh, promise: operation };
  try {
    return await operation;
  } finally {
    if (refreshInFlight?.promise === operation) {
      refreshInFlight = null;
    }
  }
}

async function authenticatedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const initial = getStoredTokens();
  if (!initial.access) {
    throw new Error('Authentication required');
  }

  const send = (access: string) => fetch(`${API_ROOT}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${access}`,
    },
  });

  let response = await send(initial.access);
  if (response.status !== 401) {
    return response;
  }

  const latest = getStoredTokens();
  let tokens: TokenPair;
  if (latest.access && latest.access !== initial.access && latest.refresh) {
    tokens = { access: latest.access, refresh: latest.refresh };
  } else if (latest.refresh) {
    tokens = await refreshToken(latest.refresh);
  } else {
    const currentAtFailure = getStoredTokens();
    if (currentAtFailure.access === initial.access && !currentAtFailure.refresh) {
      clearTokens();
    }
    throw await responseError(response, 'Authentication required');
  }

  response = await send(tokens.access);
  if (response.status === 401) {
    const currentAfterRetry = getStoredTokens();
    if (
      currentAfterRetry.access === tokens.access
      && currentAfterRetry.refresh === tokens.refresh
    ) {
      clearTokens();
    }
  }
  return response;
}

const apiClient = {
  async login(username: string, password: string): Promise<TokenPair> {
    const response = await fetch(`${API_ROOT}/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      throw await responseError(response, 'Login failed');
    }

    const data: unknown = await response.json();
    if (
      typeof data !== 'object'
      || data === null
      || !('access' in data)
      || typeof data.access !== 'string'
      || !('refresh' in data)
      || typeof data.refresh !== 'string'
    ) {
      throw new Error('Invalid login response');
    }
    return { access: data.access, refresh: data.refresh };
  },

  refreshToken,

  async getCurrentUser(): Promise<Record<string, unknown>> {
    const response = await authenticatedFetch('/accounts/user/');
    if (!response.ok) {
      throw await responseError(response, 'Failed to fetch user');
    }
    return await response.json() as Record<string, unknown>;
  },

  async logout(refreshTokenValue: string): Promise<void> {
    const response = await fetch(`${API_ROOT}/accounts/user/logout/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshTokenValue }),
    });

    if (!response.ok) {
      throw await responseError(response, 'Logout failed');
    }
  },

  async getRobots(): Promise<unknown> {
    const response = await authenticatedFetch('/robots/manage/');
    if (!response.ok) {
      throw await responseError(response, 'Failed to fetch robots');
    }
    return await response.json();
  },

  storeTokens(access: string, refresh: string): void {
    storeTokens({ access, refresh });
  },

  getStoredTokens,

  clearTokens,
};

export default apiClient;
