import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './app.js';

test('run uppercases and trims', () => {
  assert.equal(run('  hello '), 'HELLO');
});
