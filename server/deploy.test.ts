import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveWorkersDeployRun, workerNameFor } from './deploy';
import type { Workspace } from './workspaces';

function makeWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    name: '@demo/web',
    version: '1.0.0',
    path: '/repo/apps/web',
    relativePath: 'apps/web',
    scripts: { build: 'next build' },
    deploy: {
      provider: 'cloudflare-workers',
      projectName: 'demo-web',
      outputDir: 'dist',
      url: 'https://demo-web.workers.dev',
    },
    ...overrides,
  };
}

test('resolveWorkersDeployRun: nextjs builds via OpenNext and deploys with its wrangler.jsonc', () => {
  const run = resolveWorkersDeployRun({
    workspace: makeWorkspace(),
    targetRepo: '/repo',
    pnpmCommand: '/bin/pnpm',
    stack: 'nextjs',
  });

  assert.equal(run.command, 'bash');
  assert.deepEqual(run.args, ['-c', run.script]);
  assert.match(run.script, /opennextjs-cloudflare/);
  assert.match(run.script, /wrangler deploy.*--config.*\.open-next\/wrangler\.jsonc/);
  // No Pages commands, no project create (Workers auto-creates).
  assert.doesNotMatch(run.script, /wrangler pages/);
  assert.doesNotMatch(run.script, /pages project create/);
});

test('resolveWorkersDeployRun: vite-spa runs build and generates a temp wrangler.jsonc with SPA fallback', () => {
  const run = resolveWorkersDeployRun({
    workspace: makeWorkspace({ name: '@demo/dashboard' }),
    targetRepo: '/repo',
    pnpmCommand: 'pnpm',
    stack: 'vite-spa',
  });

  assert.match(run.script, /"\$PNPM" run build/);
  assert.match(run.script, /not_found_handling.*single-page-application/);
  assert.match(run.script, /"directory": "\.\/dist"/);
  assert.match(run.script, /wrangler deploy.*--name.*dashboard/);
  // Cleans up the generated config.
  assert.match(run.script, /rm -f \.\/\.monoboard-deploy\.jsonc/);
});

test('resolveWorkersDeployRun: hono deploys directly with no build step', () => {
  const run = resolveWorkersDeployRun({
    workspace: makeWorkspace({ scripts: {} }),
    targetRepo: '/repo',
    pnpmCommand: 'pnpm',
    stack: 'hono',
  });

  assert.match(run.script, /wrangler deploy/);
  assert.doesNotMatch(run.script, /run build/);
  assert.doesNotMatch(run.script, /monoboard-deploy\.jsonc/);
});

test('resolveWorkersDeployRun: unknown stack throws with guidance', () => {
  assert.throws(
    () =>
      resolveWorkersDeployRun({
        workspace: makeWorkspace(),
        targetRepo: '/repo',
        pnpmCommand: 'pnpm',
        stack: 'unknown',
      }),
    /monoboard\.stack/,
  );
});

test('resolveWorkersDeployRun rejects workspaces without deploy metadata', () => {
  assert.throws(
    () =>
      resolveWorkersDeployRun({
        workspace: {
          name: '@demo/api',
          path: '/repo/apps/api',
          relativePath: 'apps/api',
          scripts: {},
        },
        targetRepo: '/repo',
        pnpmCommand: 'pnpm',
        stack: 'hono',
      }),
    /not deployable/,
  );
});

test('workerNameFor strips scope and sanitizes', () => {
  assert.equal(workerNameFor(makeWorkspace({ name: '@demo/web' })), 'web');
  assert.equal(workerNameFor(makeWorkspace({ name: '@demo/my-site' })), 'my');
  assert.equal(workerNameFor(makeWorkspace({ name: 'Plain_Name!' })), 'plain-name');
});
