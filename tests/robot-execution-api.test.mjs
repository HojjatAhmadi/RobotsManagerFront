import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { File } from 'node:buffer';
import { createServer } from 'vite';

async function withApiClient(run) {
  const originalFetch = globalThis.fetch;
  const originalStorage = globalThis.localStorage;
  const values = new Map([
    ['auth_access', 'test-access'],
    ['auth_refresh', 'test-refresh'],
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
    await run(apiClient);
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

test('getExecutions uses authenticated history endpoint', async () => {
  await withApiClient(async (apiClient) => {
    const expected = [{
      id: 7,
      robot: 2,
      inputs: { text: 'value' },
      status: 'queued',
      queued_at: '2026-11-29T10:00:00Z',
      started_at: null,
      finished_at: null,
      console_log: '',
    }];

    globalThis.fetch = async (input, init = {}) => {
      assert.equal(String(input), 'http://127.0.0.1:8000/api/robots/execution/');
      assert.equal(init.headers.Authorization, 'Bearer test-access');
      return new Response(JSON.stringify(expected), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    assert.deepEqual(await apiClient.getExecutions(), expected);
  });
});

test('getRobots rejects malformed forms', async () => {
  await withApiClient(async (apiClient) => {
    globalThis.fetch = async () => new Response(JSON.stringify([{
      rid: 1,
      name: 'ربات',
      description: 'توضیح',
      forms: 'invalid',
      can_use: 1,
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } });

    await assert.rejects(apiClient.getRobots(), /فرم|forms|Invalid/i);
  });
});

test('JSON execution start sends rid and inputs', async () => {
  await withApiClient(async (apiClient) => {
    globalThis.fetch = async (input, init = {}) => {
      assert.equal(String(input), 'http://127.0.0.1:8000/api/robots/execution/start/');
      assert.equal(init.method, 'POST');
      assert.equal(init.headers.Authorization, 'Bearer test-access');
      assert.equal(init.headers['Content-Type'], 'application/json');
      assert.deepEqual(JSON.parse(init.body), { rid: 3, inputs: { amount: 10 } });
      return new Response(JSON.stringify({
        id: 9,
        robot: 3,
        inputs: { amount: 10 },
        status: 'queued',
        queued_at: '2026-11-29T10:00:00Z',
        started_at: null,
        finished_at: null,
        console_log: '',
      }), { status: 202, headers: { 'Content-Type': 'application/json' } });
    };

    const result = await apiClient.startRobotExecution(3, {
      inputs: { amount: 10 },
      files: {},
    });
    assert.equal(result.status, 'queued');
  });
});

test('multipart execution start sends named file and JSON-string inputs', async () => {
  await withApiClient(async (apiClient) => {
    globalThis.fetch = async (input, init = {}) => {
      assert.equal(String(input), 'http://127.0.0.1:8000/api/robots/execution/start/');
      assert.equal(init.method, 'POST');
      assert.equal(init.headers.Authorization, 'Bearer test-access');
      assert.equal(init.headers['Content-Type'], undefined);
      assert.equal(init.body instanceof FormData, true);
      assert.equal(init.body.get('rid'), '4');
      assert.equal(init.body.get('inputs'), JSON.stringify({ title: 'نمونه' }));
      const file = init.body.get('upload');
      assert.equal(file instanceof File, true);
      assert.equal(file.name, 'sample.txt');
      return new Response(JSON.stringify({
        id: 11,
        robot: 4,
        inputs: { title: 'نمونه' },
        status: 'pending',
        queued_at: null,
        started_at: null,
        finished_at: null,
        console_log: '',
      }), { status: 202, headers: { 'Content-Type': 'application/json' } });
    };

    const file = new File(['hello'], 'sample.txt', { type: 'text/plain' });
    await apiClient.startRobotExecution(4, {
      inputs: { title: 'نمونه' },
      files: { upload: file },
    });
  });
});

test('start execution exposes validation and rate-limit API errors', async () => {
  await withApiClient(async (apiClient) => {
    globalThis.fetch = async () => new Response(JSON.stringify({
      inputs: ['فیلد الزامی است'],
    }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    await assert.rejects(
      apiClient.startRobotExecution(5, { inputs: {}, files: {} }),
      (error) => error.status === 400 && /فیلد الزامی است/.test(error.message),
    );

    globalThis.fetch = async () => new Response(JSON.stringify({
      detail: 'درخواست‌های زیاد',
    }), { status: 429, headers: { 'Content-Type': 'application/json' } });

    await assert.rejects(
      apiClient.startRobotExecution(5, { inputs: {}, files: {} }),
      (error) => error.status === 429 && /درخواست‌های زیاد/.test(error.message),
    );
  });
});
