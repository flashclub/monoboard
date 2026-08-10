import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { installMonoBoard } from './installer';

test('installMonoBoard creates an isolated .monoboard app inside a target monorepo', async () => {
  const sourceRoot = await mkdtemp(path.join(tmpdir(), 'monoboard-source-'));
  const targetRepo = await mkdtemp(path.join(tmpdir(), 'monoboard-target-'));

  try {
    await createFakeSource(sourceRoot);
    await writeFile(path.join(targetRepo, 'pnpm-workspace.yaml'), 'packages:\n  - apps/*\n');

    const result = await installMonoBoard({
      sourceRoot,
      targetRepo,
      installDependencies: false,
    });

    assert.equal(result.installRoot, path.join(targetRepo, '.monoboard'));
    assert.equal(result.appRoot, path.join(targetRepo, '.monoboard', 'app'));
    await access(path.join(result.appRoot, 'package.json'), constants.R_OK);
    await access(path.join(result.appRoot, 'server', 'index.ts'), constants.R_OK);
    await access(path.join(result.appRoot, 'apps', 'dashboard', 'package.json'), constants.R_OK);
    await assert.rejects(
      () => access(path.join(result.appRoot, 'server', 'workspaces.test.ts'), constants.R_OK),
      /ENOENT/
    );
    await assert.rejects(
      () => access(path.join(result.appRoot, 'apps', 'dashboard', 'dist', 'index.html'), constants.R_OK),
      /ENOENT/
    );
    assert.equal(
      await readFile(path.join(result.appRoot, 'pnpm-workspace.yaml'), 'utf8'),
      'packages:\n  - apps/dashboard\n'
    );
    assert.equal(
      await readFile(path.join(result.appRoot, '.npmrc'), 'utf8'),
      'onlyBuiltDependencies[]=esbuild\nengine-strict=true\n'
    );

    const config = JSON.parse(
      await readFile(path.join(targetRepo, '.monoboard', 'monoboard.config.json'), 'utf8')
    ) as { targetRepo: string; appRoot: string };
    assert.equal(config.targetRepo, targetRepo);
    assert.equal(config.appRoot, result.appRoot);

    const startScript = await readFile(path.join(targetRepo, '.monoboard', 'start.sh'), 'utf8');
    assert.match(startScript, /MONOBOARD_TARGET_REPO=/);
    assert.match(startScript, /BACKEND_PORT="\$\{PORT:-1709\}"/);
    // Uses pnpm/node from PATH (no hardcoded absolute paths).
    assert.match(startScript, /pnpm install/);
    assert.match(startScript, /pnpm build:dashboard/);
    assert.match(startScript, /PORT="\$BACKEND_PORT" exec pnpm start/);
    assert.doesNotMatch(startScript, /MONOBOARD_PNPM_PATH/);
    assert.doesNotMatch(startScript, /export PATH=/);
    assert.doesNotMatch(startScript, /dev:dashboard/);
    assert.doesNotMatch(startScript, /VITE_API_BASE_URL/);
  } finally {
    await rm(sourceRoot, { recursive: true, force: true });
    await rm(targetRepo, { recursive: true, force: true });
  }
});

test('installMonoBoard refuses to install outside a pnpm monorepo', async () => {
  const sourceRoot = await mkdtemp(path.join(tmpdir(), 'monoboard-source-'));
  const targetRepo = await mkdtemp(path.join(tmpdir(), 'monoboard-target-'));

  try {
    await createFakeSource(sourceRoot);

    await assert.rejects(
      () =>
        installMonoBoard({
          sourceRoot,
          targetRepo,
          installDependencies: false,
        }),
      /pnpm-workspace.yaml/
    );
  } finally {
    await rm(sourceRoot, { recursive: true, force: true });
    await rm(targetRepo, { recursive: true, force: true });
  }
});

async function createFakeSource(sourceRoot: string) {
  await mkdir(path.join(sourceRoot, 'server'), { recursive: true });
  await mkdir(path.join(sourceRoot, 'apps', 'dashboard'), { recursive: true });
  await writeFile(path.join(sourceRoot, 'package.json'), JSON.stringify({ scripts: {} }));
  await writeFile(path.join(sourceRoot, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0\n');
  await writeFile(path.join(sourceRoot, 'tsconfig.json'), '{}\n');
  await writeFile(path.join(sourceRoot, 'server', 'index.ts'), 'console.log("server")\n');
  await writeFile(path.join(sourceRoot, 'server', 'workspaces.test.ts'), 'console.log("test")\n');
  await writeFile(path.join(sourceRoot, 'apps', 'dashboard', 'package.json'), JSON.stringify({ scripts: {} }));
  await mkdir(path.join(sourceRoot, 'apps', 'dashboard', 'dist'), { recursive: true });
  await writeFile(path.join(sourceRoot, 'apps', 'dashboard', 'dist', 'index.html'), '<div>dist</div>\n');
  await mkdir(path.join(sourceRoot, 'node_modules'), { recursive: true });
  await writeFile(path.join(sourceRoot, 'node_modules', 'ignored.txt'), 'ignored\n');
}
