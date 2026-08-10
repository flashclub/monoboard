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
      JSON.stringify({
        name: '@demo/web',
        version: '1.2.3',
        description: 'Customer dashboard',
        scripts: { dev: 'vite' },
        dependencies: { '@demo/research': 'workspace:*' },
        monoboard: { category: 'saas', stage: 'building' },
      })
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
        description: workspace.description,
        relativePath: workspace.relativePath,
        scripts: workspace.scripts,
        dependencies: workspace.dependencies,
        category: workspace.category,
        stage: workspace.stage,
        capabilities: workspace.capabilities,
        deploy: workspace.deploy,
      })),
      [
        {
          name: '@demo/web',
          version: '1.2.3',
          description: 'Customer dashboard',
          relativePath: 'apps/web',
          scripts: { dev: 'vite' },
          dependencies: ['@demo/research'],
          category: 'saas',
          stage: 'building',
          capabilities: [],
          deploy: undefined,
        },
        {
          name: '@demo/utils',
          version: undefined,
          description: undefined,
          relativePath: 'packages/utils',
          scripts: { test: 'vitest' },
          dependencies: [],
          category: undefined,
          stage: undefined,
          capabilities: [],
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

test('getWorkspaces reads shared capability metadata', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-capabilities-'));

  try {
    await mkdir(path.join(root, 'packages', 'research'), { recursive: true });
    await writeFile(path.join(root, 'pnpm-workspace.yaml'), 'packages:\n  - packages/*\n');
    await writeFile(
      path.join(root, 'packages', 'research', 'package.json'),
      JSON.stringify({
        name: '@demo/research',
        monoboard: {
          description: 'Reusable market research tools',
          capabilities: [
            {
              id: 'keyword-research',
              label: '关键词研究',
              description: '统一关键词发现与分析入口',
            },
            'public-api',
            { id: '', label: 'ignored' },
          ],
        },
      }),
    );

    const [workspace] = await getWorkspaces(root);

    assert.equal(workspace.description, 'Reusable market research tools');
    assert.deepEqual(workspace.capabilities, [
      { id: 'keyword-research', label: '关键词研究', description: '统一关键词发现与分析入口' },
      { id: 'public-api', label: 'public-api' },
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('getWorkspaces hides internal workspaces from the project list', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'monoboard-hidden-workspace-'));

  try {
    await mkdir(path.join(root, 'ui'), { recursive: true });
    await mkdir(path.join(root, 'apps', 'customer-portal'), { recursive: true });
    await writeFile(path.join(root, 'pnpm-workspace.yaml'), 'packages:\n  - ui\n  - apps/*\n');
    await writeFile(
      path.join(root, 'ui', 'package.json'),
      JSON.stringify({ name: '@monoboard/ui', monoboard: { hidden: true } }),
    );
    await writeFile(
      path.join(root, 'apps', 'customer-portal', 'package.json'),
      JSON.stringify({ name: '@demo/customer-portal', scripts: { dev: 'vite' } }),
    );

    const workspaces = await getWorkspaces(root);

    assert.deepEqual(workspaces.map((workspace) => workspace.name), ['@demo/customer-portal']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
