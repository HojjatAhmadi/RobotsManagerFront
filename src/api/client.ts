import type {
  RobotApiItem,
  RobotExecution,
  RobotExecutionSubmission,
  RobotFormField,
} from './robot-types';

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
  if (typeof data === 'object' && data !== null) {
    if ('detail' in data && typeof data.detail === 'string') {
      return new ApiError(data.detail, response.status);
    }
    if ('error' in data && typeof data.error === 'string') {
      return new ApiError(data.error, response.status);
    }
    if ('inputs' in data) {
      const inputs = data.inputs;
      if (typeof inputs === 'string') {
        return new ApiError(inputs, response.status);
      }
      if (Array.isArray(inputs) && inputs.every((item) => typeof item === 'string')) {
        return new ApiError(inputs.join('؛ '), response.status);
      }
    }
  }
  return new ApiError(fallback, response.status);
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

function isNullableNumberOrString(value: unknown): value is number | string | null {
  return value === null || typeof value === 'number' || typeof value === 'string';
}

function parseRobotFormField(value: unknown): RobotFormField {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Invalid robot form field');
  }
  const field = value as Record<string, unknown>;
  if (
    typeof field.name !== 'string'
    || typeof field.label !== 'string'
    || typeof field.type !== 'string'
    || typeof field.description !== 'string'
    || typeof field.required !== 'boolean'
  ) {
    throw new Error('Invalid robot form field');
  }
  if (
    (field.max_length !== null && typeof field.max_length !== 'number')
    || !isNullableNumberOrString(field.min_value)
    || !isNullableNumberOrString(field.max_value)
    || (
      field.allowed_extensions !== null
      && (
        !Array.isArray(field.allowed_extensions)
        || !field.allowed_extensions.every((item) => typeof item === 'string')
      )
    )
    || (field.max_file_size !== null && typeof field.max_file_size !== 'number')
  ) {
    throw new Error('Invalid robot form constraints');
  }
  return {
    name: field.name,
    label: field.label,
    type: field.type,
    description: field.description,
    required: field.required,
    max_length: field.max_length as number | null,
    min_value: field.min_value,
    max_value: field.max_value,
    allowed_extensions: field.allowed_extensions as string[] | null,
    max_file_size: field.max_file_size as number | null,
  };
}

function parseRobot(value: unknown): RobotApiItem {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Invalid robot response');
  }
  const robot = value as Record<string, unknown>;
  if (
    typeof robot.rid !== 'number'
    || typeof robot.name !== 'string'
    || typeof robot.description !== 'string'
    || !Array.isArray(robot.forms)
    || (robot.can_use !== 0 && robot.can_use !== 1)
  ) {
    throw new Error('Invalid robot response');
  }
  return {
    rid: robot.rid,
    name: robot.name,
    description: robot.description,
    forms: robot.forms.map(parseRobotFormField),
    can_use: robot.can_use,
  };
}

function parseExecution(value: unknown): RobotExecution {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Invalid execution response');
  }
  const execution = value as Record<string, unknown>;
  if (
    typeof execution.id !== 'number'
    || typeof execution.robot !== 'number'
    || typeof execution.status !== 'string'
  ) {
    throw new Error('Invalid execution response');
  }
  for (const key of ['queued_at', 'started_at', 'finished_at']) {
    if (execution[key] !== null && typeof execution[key] !== 'string') {
      throw new Error('Invalid execution timestamp');
    }
  }
  if (typeof execution.console_log !== 'string') {
    throw new Error('Invalid execution console log');
  }
  return {
    id: execution.id,
    robot: execution.robot,
    inputs: execution.inputs,
    status: execution.status,
    queued_at: execution.queued_at as string | null,
    started_at: execution.started_at as string | null,
    finished_at: execution.finished_at as string | null,
    console_log: execution.console_log,
  };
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

  async getRobots(): Promise<RobotApiItem[]> {
    const response = await authenticatedFetch('/robots/manage/');
    if (!response.ok) {
      throw await responseError(response, 'Failed to fetch robots');
    }
    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid robots response');
    }
    return data.map(parseRobot);
  },

  async getExecutions(): Promise<RobotExecution[]> {
    const response = await authenticatedFetch('/robots/execution/');
    if (!response.ok) {
      throw await responseError(response, 'Failed to fetch execution history');
    }
    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Invalid execution history response');
    }
    return data.map(parseExecution);
  },

  async startRobotExecution(
    rid: number,
    submission: RobotExecutionSubmission,
  ): Promise<RobotExecution> {
    let init: RequestInit;
    if (Object.keys(submission.files).length === 0) {
      init = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rid, inputs: submission.inputs }),
      };
    } else {
      const body = new FormData();
      body.append('rid', String(rid));
      body.append('inputs', JSON.stringify(submission.inputs));
      for (const [name, file] of Object.entries(submission.files)) {
        body.append(name, file);
      }
      init = { method: 'POST', body };
    }

    const response = await authenticatedFetch('/robots/execution/start/', init);
    if (!response.ok) {
      throw await responseError(response, 'Failed to start robot execution');
    }
    const data: unknown = await response.json();
    return parseExecution(data);
  },

  storeTokens(access: string, refresh: string): void {
    storeTokens({ access, refresh });
  },

  getStoredTokens,

  clearTokens,
};

export default apiClient;
