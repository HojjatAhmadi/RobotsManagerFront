import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { createServer } from 'vite';

test('the Robots page and application route modules compile and export components', async () => {
  const vite = await createServer({
    configFile: resolve('vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const robotsModule = await vite.ssrLoadModule('/src/pages/Robots.tsx');
    const appModule = await vite.ssrLoadModule('/src/App.tsx');

    assert.equal(typeof robotsModule.default, 'function');
    assert.equal(typeof appModule.default, 'function');
  } finally {
    await vite.close();
  }
});
