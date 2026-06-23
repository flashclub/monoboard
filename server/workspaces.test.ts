import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { getWorkspaces } from './workspaces';

test('getWorkspaces reads pnpm workspace packages and scripts', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-workspaces-'));

  try {
    await mkdir(path.join(root, 'apps', 'web'), { recursive: true });
    await mkdir(path.join(root, 'packages', 'utils'), { recursive: true });
    await writeFile(
      path.join(root, 'pnpm-workspace.yaml'),
      ['packages:', '  - apps/*', '  - packages/*'].join('\n')
    );
    await writeFile(
      path.join(root, 'apps', 'web', 'package.json'),
      JSON.stringify({ name: '@demo/web', version: '1.2.3', scripts: { dev: 'vite' } })
    );
    await writeFile(
      path.join(root, 'packages', 'utils', 'package.json'),
      JSON.stringify({ name: '@demo/utils', scripts: { test: 'vitest' } })
    );

    const workspaces = await getWorkspaces(root);

    assert.deepEqual(
      workspaces.map((workspace) => ({
        name: workspace.name,
        version: workspace.version,
        relativePath: workspace.relativePath,
        scripts: workspace.scripts,
        deploy: workspace.deploy,
      })),
      [
        {
          name: '@demo/web',
          version: '1.2.3',
          relativePath: 'apps/web',
          scripts: { dev: 'vite' },
          deploy: undefined,
        },
        {
          name: '@demo/utils',
          version: undefined,
          relativePath: 'packages/utils',
          scripts: { test: 'vitest' },
          deploy: undefined,
        },
      ]
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('getWorkspaces detects Cloudflare Workers deploy targets from build scripts', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-deploy-workspaces-'));

  try {
    await mkdir(path.join(root, 'apps', 'site'), { recursive: true });
    await writeFile(path.join(root, 'pnpm-workspace.yaml'), 'packages:\n  - apps/*\n');
    await writeFile(
      path.join(root, 'apps', 'site', 'package.json'),
      JSON.stringify({
        name: '@demo/marketing-site',
        scripts: { build: 'next build' },
        monoboard: {
          deploy: {
            projectName: 'demo-marketing',
            outputDir: 'dist',
          },
        },
      })
    );

    const [workspace] = await getWorkspaces(root);

    assert.deepEqual(workspace.deploy, {
      provider: 'cloudflare-workers',
      projectName: 'demo-marketing',
      outputDir: 'dist',
      url: 'https://demo-marketing.workers.dev',
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('getWorkspaces returns an empty list when pnpm-workspace.yaml is missing', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-no-workspace-'));

  try {
    assert.deepEqual(await getWorkspaces(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
