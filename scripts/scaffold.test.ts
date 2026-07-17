import assert from 'node:assert/strict';
import { access, constants, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createSaaSApp, titleCase, PLACEHOLDERS } from './scaffold';

test('titleCase converts slug to display name', () => {
  // titleCase is a generic word-caser; it does NOT special-case acronyms
  // (e.g. "saas" → "Saas", not "SaaS"). Use --title to override acronyms.
  assert.equal(titleCase('my-saas'), 'My Saas');
  assert.equal(titleCase('acme-tool'), 'Acme Tool');
  assert.equal(titleCase('single'), 'Single');
});

test('createSaaSApp copies template and replaces placeholders', async () => {
  const templateDir = await mkdtemp(path.join(tmpdir(), 'tmpl-'));
  const targetParent = await mkdtemp(path.join(tmpdir(), 'tgt-'));
  const targetDir = path.join(targetParent, 'my-saas');

  try {
    // Minimal fake template
    await writeFile(
      path.join(templateDir, 'package.json'),
      JSON.stringify({ name: '@@SAAS_NAME@@', title: '@@SAAS_TITLE@@' })
    );
    await mkdir(path.join(templateDir, 'sub'), { recursive: true });
    await writeFile(
      path.join(templateDir, 'sub', 'config.jsonc'),
      `{ "name": "@@SAAS_SLUG@@", "db": "@@D1_DB_NAME@@" }`
    );

    const result = await createSaaSApp({
      templateDir,
      targetDir,
      name: 'my-saas',
    });

    assert.equal(result.targetDir, targetDir);
    assert.equal(result.filesWritten, 2);

    const pkg = JSON.parse(await readFile(path.join(targetDir, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'my-saas');
    assert.equal(pkg.title, 'My Saas');

    const cfg = await readFile(path.join(targetDir, 'sub', 'config.jsonc'), 'utf8');
    assert.match(cfg, /"name": "my-saas"/);
    assert.match(cfg, /"db": "my-saas"/);
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(targetParent, { recursive: true, force: true });
  }
});

test('createSaaSApp refuses existing target directory', async () => {
  const templateDir = await mkdtemp(path.join(tmpdir(), 'tmpl-'));
  const targetParent = await mkdtemp(path.join(tmpdir(), 'tgt-'));
  const targetDir = path.join(targetParent, 'exists');

  try {
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(templateDir, 'package.json'), '{}');

    await assert.rejects(
      () => createSaaSApp({ templateDir, targetDir, name: 'exists' }),
      /already exists/
    );
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(targetParent, { recursive: true, force: true });
  }
});

test('createSaaSApp skips node_modules and build artifacts', async () => {
  const templateDir = await mkdtemp(path.join(tmpdir(), 'tmpl-'));
  const targetParent = await mkdtemp(path.join(tmpdir(), 'tgt-'));
  const targetDir = path.join(targetParent, 'my-saas');

  try {
    await writeFile(path.join(templateDir, 'package.json'), '{"name":"@@SAAS_NAME@@"}');
    await mkdir(path.join(templateDir, 'node_modules', 'pkg'), { recursive: true });
    await writeFile(path.join(templateDir, 'node_modules', 'pkg', 'index.js'), 'module.exports');
    await mkdir(path.join(templateDir, '.next'), { recursive: true });
    await writeFile(path.join(templateDir, '.next', 'cache.json'), '{}');

    await createSaaSApp({ templateDir, targetDir, name: 'my-saas' });

    await assert.rejects(
      () => access(path.join(targetDir, 'node_modules'), constants.R_OK),
      /ENOENT/
    );
    await assert.rejects(
      () => access(path.join(targetDir, '.next'), constants.R_OK),
      /ENOENT/
    );
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(targetParent, { recursive: true, force: true });
  }
});

test('createSaaSApp rejects invalid slug', async () => {
  const templateDir = await mkdtemp(path.join(tmpdir(), 'tmpl-'));
  const targetParent = await mkdtemp(path.join(tmpdir(), 'tgt-'));
  try {
    await assert.rejects(
      () => createSaaSApp({
        templateDir,
        targetDir: path.join(targetParent, 'Bad'),
        name: 'Bad Name',
      }),
      /invalid.*slug/i
    );
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(targetParent, { recursive: true, force: true });
  }
});

// Silence unused-import warning in some eslint configs.
void PLACEHOLDERS;
