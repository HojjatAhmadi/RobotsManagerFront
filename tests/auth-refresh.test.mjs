import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { createServer } from 'vite';

async function withApiClient(run) {
  const originalFetch = globalThis.fetch;
  const originalStorage = globalThis.localStorage;
  const values = new Map([
    ['auth_access', 'expired-test-access'],
    ['auth_refresh', 'initial-test-refresh'],
  ]);
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };

  const vite = await createServer({
    configFile: resolve('vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const { default: apiClient } = await vite.ssrLoadModule('/src/api/client.ts');
    await run(apiClient, values);
  } finally {
    await vite.close();
    globalThis.fetch = originalFetch;
    if (originalStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = originalStorage;
    }
  }
}

test('concurrent current-user requests share a refresh and retry with persisted tokens', async () => {
  await withApiClient(async (apiClient, values) => {
    let refreshRequests = 0;
    let currentUserRequests = 0;

    globalThis.fetch = async (input, init = {}) => {
      const url = String(input);

      if (url.includes('/api/token/refresh/')) {
        refreshRequests += 1;
        return new Response(JSON.stringify({
          access: 'rotated-test-access',
          refresh: 'rotated-test-refresh',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      currentUserRequests += 1;
      if (init.headers?.Authorization === 'Bearer rotated-test-access') {
        return new Response(JSON.stringify({ username: 'test-user' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ detail: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const results = await Promise.allSettled([
      apiClient.getCurrentUser(),
      apiClient.getCurrentUser(),
    ]);

    assert.equal(results.every((result) => result.status === 'fulfilled'), true);
    assert.equal(refreshRequests, 1);
    assert.equal(currentUserRequests, 4);
    assert.equal(values.get('auth_access') === 'rotated-test-access', true);
    assert.equal(values.get('auth_refresh') === 'rotated-test-refresh', true);
  });
});

test('a rejected refresh is attempted once and clears the invalid session', async () => {
  await withApiClient(async (apiClient, values) => {
    let refreshRequests = 0;
    let currentUserRequests = 0;

    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/token/refresh/')) {
        refreshRequests += 1;
        return new Response(JSON.stringify({ detail: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      currentUserRequests += 1;
      return new Response(JSON.stringify({ detail: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    await assert.rejects(apiClient.getCurrentUser());

    assert.equal(refreshRequests, 1);
    assert.equal(currentUserRequests, 1);
    assert.equal(values.has('auth_access'), false);
    assert.equal(values.has('auth_refresh'), false);
  });
});

test('a malformed rotated-token response clears the session instead of reusing its old refresh token', async () => {
  await withApiClient(async (apiClient, values) => {
    globalThis.fetch = async () => new Response(JSON.stringify({
      access: 'rotated-test-access',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

    await assert.rejects(apiClient.refreshToken('initial-test-refresh'), /Invalid token refresh response/);

    assert.equal(values.has('auth_access'), false);
    assert.equal(values.has('auth_refresh'), false);
  });
});

test('a late rejection from an old refresh cannot clear a newer login session', async () => {
  await withApiClient(async (apiClient, values) => {
    let beginReadingError;
    let rejectResponse;
    const readingError = new Promise((resolve) => {
      beginReadingError = resolve;
    });

    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      json: () => {
        beginReadingError();
        return new Promise((resolve) => {
          rejectResponse = resolve;
        });
      },
    });

    const refresh = apiClient.refreshToken('initial-test-refresh');
    await readingError;
    apiClient.storeTokens('newer-test-access', 'newer-test-refresh');
    rejectResponse({ detail: 'Unauthorized' });

    const tokens = await refresh;
    assert.equal(tokens.access === 'newer-test-access', true);
    assert.equal(values.get('auth_access') === 'newer-test-access', true);
    assert.equal(values.get('auth_refresh') === 'newer-test-refresh', true);
  });
});

test('a late unauthorized retry cannot clear tokens from a newer login', async () => {
  await withApiClient(async (apiClient, values) => {
    let beginRetry;
    let finishRetry;
    const retryStarted = new Promise((resolve) => {
      beginRetry = resolve;
    });

    globalThis.fetch = async (input, init = {}) => {
      if (String(input).includes('/api/token/refresh/')) {
        return new Response(JSON.stringify({
          access: 'rotated-test-access',
          refresh: 'rotated-test-refresh',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (init.headers?.Authorization === 'Bearer rotated-test-access') {
        beginRetry();
        return new Promise((resolve) => {
          finishRetry = () => resolve(new Response(JSON.stringify({
            detail: 'Unauthorized',
          }), { status: 401, headers: { 'Content-Type': 'application/json' } }));
        });
      }

      return new Response(JSON.stringify({ detail: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const request = apiClient.getCurrentUser();
    await retryStarted;
    apiClient.storeTokens('newer-test-access', 'newer-test-refresh');
    finishRetry();

    await assert.rejects(request);

    assert.equal(values.get('auth_access') === 'newer-test-access', true);
    assert.equal(values.get('auth_refresh') === 'newer-test-refresh', true);
  });
});
