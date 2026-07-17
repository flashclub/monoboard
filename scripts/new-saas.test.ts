import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parseNewSaasArgs } from './new-saas-args';
import { createSaaSApp, PLACEHOLDERS } from './scaffold';

test('end-to-end: scaffold produces a valid app from a realistic template', async () => {
  const templateDir = await mkdtemp(path.join(tmpdir(), 'tmpl-real-'));
  const appsParent = await mkdtemp(path.join(tmpdir(), 'apps-parent-'));

  try {
    // Build a realistic mini template mirroring templates/nextjs structure
    await writeFile(
      path.join(templateDir, 'package.json'),
      JSON.stringify({
        name: '@@SAAS_NAME@@',
        scripts: { dev: 'next dev' },
      })
    );
    await writeFile(
      path.join(templateDir, 'wrangler.jsonc'),
      `{ "name": "@@SAAS_SLUG@@", "d1": "@@D1_DB_NAME@@" }`
    );
    await writeFile(path.join(templateDir, 'README.md'), '# @@SAAS_TITLE@@\n');
    await mkdir(path.join(templateDir, 'src', 'app'), { recursive: true });
    await writeFile(
      path.join(templateDir, 'src', 'app', 'layout.tsx'),
      `export const title = "@@SAAS_TITLE@@";`
    );

    const args = parseNewSaasArgs(['my-cool-tool'], '/cwd', '/fake/root');
    const targetDir = path.join(appsParent, 'my-cool-tool');

    const result = await createSaaSApp({
      templateDir,
      targetDir,
      name: args.name,
    });

    // package.json is valid JSON with replaced name
    const pkg = JSON.parse(await readFile(path.join(result.targetDir, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'my-cool-tool');

    // wrangler.jsonc placeholders replaced
    const wrangler = await readFile(path.join(result.targetDir, 'wrangler.jsonc'), 'utf8');
    assert.match(wrangler, /"name": "my-cool-tool"/);
    assert.match(wrangler, /"d1": "my-cool-tool"/);

    // README title replaced with Title Case
    const readme = await readFile(path.join(result.targetDir, 'README.md'), 'utf8');
    assert.equal(readme, '# My Cool Tool\n');

    // No placeholder residue in wrangler
    for (const placeholder of Object.values(PLACEHOLDERS)) {
      const escaped = placeholder.replace(/@/g, '\\@');
      assert.doesNotMatch(wrangler, new RegExp(escaped));
    }
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(appsParent, { recursive: true, force: true });
  }
});
