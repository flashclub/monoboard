import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseInitArgs } from './initArgs';

test('parseInitArgs defaults to cwd and installs dependencies', () => {
  assert.deepEqual(parseInitArgs([], '/repo/current'), {
    targetRepo: '/repo/current',
    installDependencies: true,
  });
});

test('parseInitArgs accepts a target repo and --no-install', () => {
  assert.deepEqual(parseInitArgs(['--no-install', '/repo/target'], '/repo/current'), {
    targetRepo: '/repo/target',
    installDependencies: false,
  });
});

test('parseInitArgs rejects unknown flags', () => {
  assert.throws(() => parseInitArgs(['--wat'], '/repo/current'), /Unknown option/);
});
