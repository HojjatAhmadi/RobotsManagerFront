import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { File } from 'node:buffer';
import { createServer } from 'vite';

async function loadValidator() {
  const vite = await createServer({
    configFile: resolve('vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    return {
      vite,
      module: await vite.ssrLoadModule('/src/components/robot-form-validation.ts'),
    };
  } catch (error) {
    await vite.close();
    throw error;
  }
}

function field(overrides = {}) {
  return {
    name: 'value',
    label: 'مقدار',
    type: 'text',
    description: '',
    required: false,
    max_length: null,
    min_value: null,
    max_value: null,
    allowed_extensions: null,
    max_file_size: null,
    ...overrides,
  };
}

test('empty schema is executable and missing required values are rejected', async () => {
  const { vite, module } = await loadValidator();
  try {
    assert.deepEqual(
      module.validateRobotForm([], {}, {}).submission,
      { inputs: {}, files: {} },
    );

    const required = field({ name: 'title', required: true });
    const result = module.validateRobotForm([required], { title: '   ' }, {});
    assert.equal(result.submission, null);
    assert.equal(result.errors.length > 0, true);
  } finally {
    await vite.close();
  }
});

test('optional blanks are omitted and bounded numbers become finite JSON numbers', async () => {
  const { vite, module } = await loadValidator();
  try {
    const optionalNumber = field({ name: 'amount', type: 'number' });
    const optionalResult = module.validateRobotForm([optionalNumber], { amount: '' }, {});
    assert.notEqual(optionalResult.submission, null);
    assert.equal(optionalResult.submission.inputs.amount, undefined);

    const boundedNumber = field({
      name: 'amount',
      type: 'number',
      min_value: '10',
      max_value: '20',
    });
    const boundedResult = module.validateRobotForm([boundedNumber], { amount: '10' }, {});
    assert.notEqual(boundedResult.submission, null);
    assert.equal(boundedResult.submission.inputs.amount, 10);

    for (const value of ['Infinity', '21', 'abc']) {
      const invalid = module.validateRobotForm([boundedNumber], { amount: value }, {});
      assert.equal(invalid.submission, null);
    }
  } finally {
    await vite.close();
  }
});

test('text length and unsupported field types are handled', async () => {
  const { vite, module } = await loadValidator();
  try {
    const text = field({ name: 'title', max_length: 3 });
    const valid = module.validateRobotForm([text], { title: '🙂اب' }, {});
    assert.notEqual(valid.submission, null);

    const tooLong = module.validateRobotForm([text], { title: '1234' }, {});
    assert.equal(tooLong.submission, null);

    const unsupported = field({ name: 'choice', type: 'select' });
    const result = module.validateRobotForm([unsupported], {}, {});
    assert.equal(result.submission, null);
    assert.deepEqual(result.unsupportedFields, ['choice']);
  } finally {
    await vite.close();
  }
});

test('required files, extensions, and exact byte limit are enforced', async () => {
  const { vite, module } = await loadValidator();
  try {
    const fileField = field({
      name: 'upload',
      type: 'file',
      required: true,
      allowed_extensions: ['TXT', 'csv'],
      max_file_size: 10,
    });

    assert.equal(
      module.validateRobotForm([fileField], {}, {}).submission,
      null,
    );

    const wrongExtension = new File(['x'], 'image.png');
    assert.equal(
      module.validateRobotForm([fileField], {}, { upload: wrongExtension }).submission,
      null,
    );

    const exactSize = new File(['1234567890'], 'sample.TXT', { type: 'text/plain' });
    const exactResult = module.validateRobotForm([fileField], {}, { upload: exactSize });
    assert.notEqual(exactResult.submission, null);
    assert.equal(exactResult.submission.files.upload, exactSize);

    const oversized = new File(['12345678901'], 'sample.txt');
    assert.equal(
      module.validateRobotForm([fileField], {}, { upload: oversized }).submission,
      null,
    );
  } finally {
    await vite.close();
  }
});
