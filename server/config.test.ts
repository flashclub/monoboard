import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { resolveTargetRepo } from './config';

test('resolveTargetRepo prefers MONOBOARD_TARGET_REPO', () => {
  assert.equal(
    resolveTargetRepo({
      cwd: '/ignored',
      env: { MONOBOARD_TARGET_REPO: '/repo/from/env', TARGET_REPO: '/legacy' },
    }),
    '/repo/from/env'
  );
});

test('resolveTargetRepo reads .monoboard config when running from .monoboard/app', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-config-'));

  try {
    await mkdir(path.join(root, '.monoboard', 'app'), { recursive: true });
    await writeFile(
      path.join(root, '.monoboard', 'monoboard.config.json'),
      JSON.stringify({ targetRepo: root })
    );

    assert.equal(
      resolveTargetRepo({
        cwd: path.join(root, '.monoboard', 'app'),
        env: {},
      }),
      root
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('resolveTargetRepo falls back to cwd without env or config', () => {
  assert.equal(resolveTargetRepo({ cwd: '/repo/current', env: {} }), '/repo/current');
});
