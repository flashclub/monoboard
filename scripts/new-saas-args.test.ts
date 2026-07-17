import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseNewSaasArgs, newSaasUsage } from './new-saas-args';

const ROOT = '/fake/monoboard';

test('parseNewSaasArgs takes a name and targets apps/<name>', () => {
  assert.deepEqual(parseNewSaasArgs(['my-saas'], '/cwd', ROOT), {
    name: 'my-saas',
    appsDir: '/cwd/apps',
    installDependencies: true,
  });
});

test('parseNewSaasArgs accepts --no-install', () => {
  assert.deepEqual(parseNewSaasArgs(['--no-install', 'my-saas'], '/cwd', ROOT), {
    name: 'my-saas',
    appsDir: '/cwd/apps',
    installDependencies: false,
  });
});

test('parseNewSaasArgs accepts --title and --db', () => {
  assert.deepEqual(
    parseNewSaasArgs(['--title', 'My Tool', '--db', 'custom-db', 'my-tool'], '/cwd', ROOT),
    {
      name: 'my-tool',
      appsDir: '/cwd/apps',
      installDependencies: true,
      title: 'My Tool',
      d1DbName: 'custom-db',
    }
  );
});

test('parseNewSaasArgs rejects missing name', () => {
  assert.throws(() => parseNewSaasArgs([], '/cwd', ROOT), /Usage/);
});

test('parseNewSaasArgs rejects invalid name', () => {
  assert.throws(() => parseNewSaasArgs(['Bad_Name'], '/cwd', ROOT), /invalid.*slug/i);
});

test('parseNewSaasArgs rejects extra positional args', () => {
  assert.throws(() => parseNewSaasArgs(['a', 'b'], '/cwd', ROOT), /Usage/);
});

test('newSaasUsage contains command and options', () => {
  const text = newSaasUsage();
  assert.match(text, /pnpm new-saas/);
  assert.match(text, /--no-install/);
  assert.match(text, /--title/);
  assert.match(text, /--db/);
});
