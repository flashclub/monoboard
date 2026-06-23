import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveScriptRun } from './scriptRunner';
import type { Workspace } from './workspaces';

const targetRepo = '/repo';
const workspaces: Workspace[] = [
  {
    name: '@demo/web',
    version: '1.0.0',
    path: '/repo/apps/web',
    relativePath: 'apps/web',
    scripts: {
      dev: 'vite',
      build: 'vite build',
    },
  },
];

test('resolveScriptRun builds a pnpm command for a known workspace script', () => {
  const run = resolveScriptRun({
    targetRepo,
    workspaces,
    workspaceRelativePath: 'apps/web',
    script: 'dev',
  });

  assert.deepEqual(run, {
    workspace: workspaces[0],
    command: 'pnpm',
    args: ['--dir', '/repo/apps/web', 'run', 'dev'],
  });
});

test('resolveScriptRun rejects unknown workspaces', () => {
  assert.throws(
    () =>
      resolveScriptRun({
        targetRepo,
        workspaces,
        workspaceRelativePath: '../outside',
        script: 'dev',
      }),
    /Unknown workspace/
  );
});

test('resolveScriptRun rejects scripts that are not declared by the workspace', () => {
  assert.throws(
    () =>
      resolveScriptRun({
        targetRepo,
        workspaces,
        workspaceRelativePath: 'apps/web',
        script: 'deploy',
      }),
    /Unknown script/
  );
});
