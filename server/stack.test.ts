import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { inferStack, resolveStack, STACK_LABELS } from './stack';
import type { Workspace } from './workspaces';

let baseDir: string;

before(async () => {
  baseDir = await mkdtemp(path.join(tmpdir(), 'monoboard-stack-'));
});

after(async () => {
  await rm(baseDir, { recursive: true, force: true });
});

async function makeProject(name: string, files: Record<string, unknown>): Promise<Workspace> {
  const dir = path.join(baseDir, name);
  await mkdir(dir, { recursive: true });
  for (const [filePath, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, filePath)), { recursive: true });
    const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    await writeFile(path.join(dir, filePath), text);
  }
  const pkg = files['package.json'] as {
    scripts?: Record<string, string>;
    monoboard?: { stack?: string };
  } | undefined;
  return {
    name,
    path: dir,
    relativePath: `apps/${name}`,
    scripts: pkg?.scripts || {},
    stack: pkg?.monoboard?.stack,
  };
}

test('inferStack detects Next.js from config + dependency', async () => {
  const ws = await makeProject('next-app', {
    'package.json': { name: 'next-app', dependencies: { next: '^15.0.0' }, scripts: { build: 'next build' } },
    'next.config.mjs': 'export default {};',
  });
  assert.equal(await inferStack(ws), 'nextjs');
});

test('inferStack detects Astro from config', async () => {
  const ws = await makeProject('astro-site', {
    'package.json': { name: 'astro-site', dependencies: { astro: '^4.0.0' } },
    'astro.config.mjs': 'export default {};',
  });
  assert.equal(await inferStack(ws), 'astro');
});

test('inferStack detects Hono from dependency', async () => {
  const ws = await makeProject('hono-api', {
    'package.json': { name: 'hono-api', dependencies: { hono: '^4.0.0' } },
  });
  assert.equal(await inferStack(ws), 'hono');
});

test('inferStack detects Vite SPA (vite config, no SSR framework)', async () => {
  const ws = await makeProject('vite-app', {
    'package.json': { name: 'vite-app', devDependencies: { vite: '^5.0.0', react: '^18.0.0' } },
    'vite.config.ts': 'export default {};',
  });
  assert.equal(await inferStack(ws), 'vite-spa');
});

test('inferStack detects native Worker from wrangler config + workers-types', async () => {
  const ws = await makeProject('cf-worker', {
    'package.json': { name: 'cf-worker', devDependencies: { '@cloudflare/workers-types': '^4.0.0' } },
    'wrangler.toml': 'name = "cf-worker"\nmain = "src/index.ts"\ncompatibility_date = "2025-01-01"',
  });
  assert.equal(await inferStack(ws), 'worker');
});

test('inferStack detects static site (only index.html, no framework)', async () => {
  const ws = await makeProject('static-site', {
    'package.json': { name: 'static-site' },
    'index.html': '<!doctype html><title>static</title>',
  });
  assert.equal(await inferStack(ws), 'static');
});

test('inferStack returns unknown when nothing matches', async () => {
  const ws = await makeProject('mystery', {
    'package.json': { name: 'mystery', dependencies: { lodash: '^4.0.0' } },
  });
  assert.equal(await inferStack(ws), 'unknown');
});

test('resolveStack honors explicit monoboard.stack over inference', async () => {
  const ws = await makeProject('forced', {
    'package.json': { name: 'forced', dependencies: { next: '^15.0.0' }, monoboard: { stack: 'hono' } },
    'next.config.mjs': 'export default {};',
  });
  // monoboard.stack = 'hono' should win even though files say nextjs.
  assert.equal(await resolveStack(ws), 'hono');
});

test('STACK_LABELS covers all known stacks', () => {
  for (const key of ['nextjs', 'nuxt', 'astro', 'vite-spa', 'hono', 'worker', 'static', 'unknown']) {
    assert.ok(STACK_LABELS[key as keyof typeof STACK_LABELS], `missing label for ${key}`);
  }
});
