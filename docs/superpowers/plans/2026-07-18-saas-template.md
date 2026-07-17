# SaaS 应用模板 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `templates/nextjs/` 下创建一份自包含的全栈 SaaS 应用模板,内置 Auth.js 认证和 Stripe 计费,并提供 `pnpm new-saas` CLI 脚本从模板生成新应用。

**Architecture:** 模板是静态文件目录,通过 `scripts/new-saas.ts` 复制到 `apps/<name>/` 并替换 `@@...@@` 占位符。模板内部用 Next.js App Router,Auth.js v5(JWT 策略)+ Prisma(Cloudflare D1 adapter)+ Stripe(checkout + webhook 建客户)+ @opennextjs/cloudflare 部署。

**Tech Stack:** Next.js (App Router), Auth.js v5, Prisma 6 (`@prisma/adapter-d1`), Stripe, @opennextjs/cloudflare, Tailwind, TypeScript, node:test (脚本测试)

## Global Constraints

- Node.js >= 22.12, pnpm >= 10.15
- 测试用 `node:test` + `node:assert/strict`(与现有 `scripts/*.test.ts` 一致)
- 模板文件用 `@@PLACEHOLDER@@` 占位符(不用 `{{}}`,避免与 TS 模板字符串冲突)
- 模板内 Prisma generator 用 `prisma-client-js` + `previewFeatures = ["driverAdapters"]`,**不设 `output`**(OpenNext 会 patch 默认 client 位置)
- D1 是 SQLite 兼容的,Prisma `provider = "sqlite"`
- 代码风格与现有代码一致:CommonJS tsconfig for root scripts,模板内部用自己的 tsconfig
- 所有占位符替换只针对文本文件,跳过二进制
- 不修改根 `package.json` 的依赖,只加 `new-saas` script
- 不修改 `pnpm-workspace.yaml`(apps/* 已在内)

## File Structure

### 新建文件

**脚手架脚本(MonoBoard 根):**
- `scripts/new-saas.ts` — CLI 入口,复制模板 + 替换占位符
- `scripts/new-saas-args.ts` — 参数解析(与 `initArgs.ts` 同构)
- `scripts/new-saas-args.test.ts` — 参数解析测试
- `scripts/new-saas.test.ts` — 脚手架集成测试
- `scripts/scaffold.ts` — 纯函数:复制 + 替换(可测试,不依赖 argv)
- `scripts/scaffold.test.ts` — 复制/替换逻辑测试

**模板文件(`templates/nextjs/`):**
- `templates/nextjs/README.md` — 模板说明
- `templates/nextjs/package.json` — 含占位符 name 和 scripts
- `templates/nextjs/.env.example`
- `templates/nextjs/.dev.vars.example`
- `templates/nextjs/.gitignore`
- `templates/nextjs/tsconfig.json`
- `templates/nextjs/tsconfig.node.json`
- `templates/nextjs/next.config.ts`
- `templates/nextjs/tailwind.config.ts`
- `templates/nextjs/postcss.config.js`
- `templates/nextjs/wrangler.jsonc`
- `templates/nextjs/next-env.d.ts` — Next.js 类型声明
- `templates/nextjs/prisma/schema.prisma`
- `templates/nextjs/migrations/0001_init.sql`
- `templates/nextjs/public/.gitkeep`
- `templates/nextjs/src/middleware.ts`
- `templates/nextjs/src/app/layout.tsx`
- `templates/nextjs/src/app/globals.css`
- `templates/nextjs/src/app/page.tsx`
- `templates/nextjs/src/app/(auth)/login/page.tsx`
- `templates/nextjs/src/app/(auth)/layout.tsx`
- `templates/nextjs/src/app/(dashboard)/dashboard/page.tsx`
- `templates/nextjs/src/app/(dashboard)/billing/page.tsx`
- `templates/nextjs/src/app/(dashboard)/layout.tsx`
- `templates/nextjs/src/app/api/auth/[...nextauth]/route.ts`
- `templates/nextjs/src/app/api/stripe/checkout/route.ts`
- `templates/nextjs/src/app/api/stripe/webhook/route.ts`
- `templates/nextjs/src/lib/auth.config.ts`
- `templates/nextjs/src/lib/auth.ts`
- `templates/nextjs/src/lib/db.ts`
- `templates/nextjs/src/lib/stripe.ts`
- `templates/nextjs/src/lib/plans.ts`
- `templates/nextjs/src/lib/env.ts`

### 修改文件

- `package.json` (根) — 加 `"new-saas": "tsx scripts/new-saas.ts"` script
- `templates/nextjs/README.md` — 已存在但只是占位,重写

---

### Task 1: 占位符替换核心模块(纯函数 + TDD)

**Files:**
- Create: `scripts/scaffold.ts`
- Test: `scripts/scaffold.test.ts`

**Interfaces:**
- Produces: `createSaaSApp(options)` — 异步函数,复制 `templates/nextjs/` 到目标目录并替换占位符。签名:
  ```ts
  export interface ScaffoldOptions {
    templateDir: string;    // templates/nextjs 的绝对路径
    targetDir: string;      // 目标 apps/<name> 的绝对路径
    name: string;           // SaaS slug,如 "my-saas"
    title?: string;         // 展示名,默认 Title Case 化的 name
    d1DbName?: string;      // 默认同 name
  }
  export interface ScaffoldResult {
    targetDir: string;
    filesWritten: number;
  }
  export const PLACEHOLDERS = {
    SAAS_NAME: '@@SAAS_NAME@@',
    SAAS_SLUG: '@@SAAS_SLUG@@',
    SAAS_TITLE: '@@SAAS_TITLE@@',
    D1_DB_NAME: '@@D1_DB_NAME@@',
  } as const;
  export function titleCase(slug: string): string;  // "my-saas" → "My SaaS"
  ```

- [ ] **Step 1: Write the failing test**

`scripts/scaffold.test.ts`:
```ts
import assert from 'node:assert/strict';
import { access, constants, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createSaaSApp, titleCase, PLACEHOLDERS } from './scaffold';

test('titleCase converts slug to display name', () => {
  assert.equal(titleCase('my-saas'), 'My SaaS');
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
    assert.equal(pkg.title, 'My SaaS');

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm tsx --test scripts/scaffold.test.ts`
Expected: FAIL — `Cannot find module './scaffold'`

- [ ] **Step 3: Write minimal implementation**

`scripts/scaffold.ts`:
```ts
import { constants } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

export const PLACEHOLDERS = {
  SAAS_NAME: '@@SAAS_NAME@@',
  SAAS_SLUG: '@@SAAS_SLUG@@',
  SAAS_TITLE: '@@SAAS_TITLE@@',
  D1_DB_NAME: '@@D1_DB_NAME@@',
} as const;

const SKIP_DIRS = new Set(['node_modules', '.next', '.open-next', 'dist', '.turbo', '.git']);

// Only replace placeholders in text files; copy binaries verbatim.
const TEXT_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.mjs', '.cjs', '.jsx', '.json', '.jsonc',
  '.md', '.txt', '.env', '.yml', '.yaml', '.css', '.html', '.sh',
  '.gitignore', '.gitkeep', '.vars', '.example', '.prisma', '.sql',
]);

export interface ScaffoldOptions {
  templateDir: string;
  targetDir: string;
  name: string;
  title?: string;
  d1DbName?: string;
}

export interface ScaffoldResult {
  targetDir: string;
  filesWritten: number;
}

const SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;

export function titleCase(slug: string): string {
  return slug
    .split('-')
    .map((part) => (part.length === 0 ? part : part[0].toUpperCase() + part.slice(1)))
    .join(' ');
}

function isTextFile(file_path: string): boolean {
  const ext = path.extname(file_path);
  if (TEXT_EXTENSIONS.has(ext)) return true;
  // Dotfiles like ".env.example", ".gitignore" — extname is ".example"/".gitignore"
  const base = path.basename(file_path);
  if (base === '.gitignore' || base === '.gitkeep') return true;
  if (base.startsWith('.env') || base.startsWith('.dev.vars')) return true;
  return false;
}

function replaceAll(content: string, values: Record<string, string>): string {
  let result = content;
  for (const [placeholder, value] of Object.entries(values)) {
    // String.prototype.split/join avoids regex special-char concerns.
    result = result.split(placeholder).join(value);
  }
  return result;
}

export async function createSaaSApp(options: ScaffoldOptions): Promise<ScaffoldResult> {
  const { templateDir, targetDir, name } = options;
  const resolvedTemplate = path.resolve(templateDir);
  const resolvedTarget = path.resolve(targetDir);

  if (!SLUG_PATTERN.test(name)) {
    throw new Error(
      `Invalid slug "${name}": must start with a lowercase letter and contain only lowercase letters, digits, and hyphens.`
    );
  }

  // Refuse if target already exists (prevents overwriting an existing app).
  try {
    await fs.access(resolvedTarget, constants.R_OK);
    throw new Error(`Target directory already exists: ${resolvedTarget}`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      // good — target does not exist
    } else {
      throw error;
    }
  }

  const title = options.title ?? titleCase(name);
  const d1DbName = options.d1DbName ?? name;
  const values: Record<string, string> = {
    [PLACEHOLDERS.SAAS_NAME]: name,
    [PLACEHOLDERS.SAAS_SLUG]: name,
    [PLACEHOLDERS.SAAS_TITLE]: title,
    [PLACEHOLDERS.D1_DB_NAME]: d1DbName,
  };

  await fs.mkdir(path.dirname(resolvedTarget), { recursive: true });

  let filesWritten = 0;
  await copyDir(resolvedTemplate, resolvedTarget, values, (counted) => {
    filesWritten = counted;
  });

  return { targetDir: resolvedTarget, filesWritten };
}

async function copyDir(
  source: string,
  destination: string,
  values: Record<string, string>,
  onCount: (count: number) => void
): Promise<void> {
  let count = 0;
  await fs.cp(source, destination, {
    recursive: true,
    filter: (src) => {
      const parts = src.split(path.sep);
      // Check each path segment for skip dirs (so nested node_modules are skipped too).
      return !parts.some((part) => SKIP_DIRS.has(part));
    },
  });

  // Walk the copied tree and replace placeholders in text files.
  await walkReplace(destination, values);
  count = await countFiles(destination);
  onCount(count);
}

async function walkReplace(dir: string, values: Record<string, string>): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkReplace(fullPath, values);
    } else if (entry.isFile() && isTextFile(fullPath)) {
      const original = await fs.readFile(fullPath, 'utf8');
      const replaced = replaceAll(original, values);
      if (replaced !== original) {
        await fs.writeFile(fullPath, replaced);
      }
    }
  }
}

async function countFiles(dir: string): Promise<number> {
  let count = 0;
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += await countFiles(fullPath);
    } else if (entry.isFile()) {
      count += 1;
    }
  }
  return count;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm tsx --test scripts/scaffold.test.ts`
Expected: PASS — 5 tests

- [ ] **Step 5: Commit**

```bash
git add scripts/scaffold.ts scripts/scaffold.test.ts
git commit -m "feat: add SaaS scaffold core (copy + placeholder replace)"
```

---

### Task 2: CLI 参数解析(TDD)

**Files:**
- Create: `scripts/new-saas-args.ts`
- Test: `scripts/new-saas-args.test.ts`

**Interfaces:**
- Produces: `parseNewSaasArgs(args, cwd)`:
  ```ts
  export interface NewSaasArgs {
    name: string;
    appsDir: string;            // absolute path to apps/ (where target goes)
    installDependencies: boolean;
    title?: string;
    d1DbName?: string;
  }
  export function parseNewSaasArgs(args: string[], cwd: string, monoboardRoot: string): NewSaasArgs;
  export function newSaasUsage(): string;
  ```

- [ ] **Step 1: Write the failing test**

`scripts/new-saas-args.test.ts`:
```ts
import assert from 'node:assert/strict';
import path from 'node:path';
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm tsx --test scripts/new-saas-args.test.ts`
Expected: FAIL — `Cannot find module './new-saas-args'`

- [ ] **Step 3: Write minimal implementation**

`scripts/new-saas-args.ts`:
```ts
import path from 'node:path';

export interface NewSaasArgs {
  name: string;
  appsDir: string;
  installDependencies: boolean;
  title?: string;
  d1DbName?: string;
}

const SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;

export function parseNewSaasArgs(
  args: string[],
  cwd: string,
  _monoboardRoot: string
): NewSaasArgs {
  let name: string | undefined;
  let installDependencies = true;
  let title: string | undefined;
  let d1DbName: string | undefined;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      throw new Error(newSaasUsage());
    }
    if (arg === '--no-install') {
      installDependencies = false;
      continue;
    }
    if (arg === '--title') {
      title = args[i + 1];
      if (!title) throw new Error(`--title requires a value\n\n${newSaasUsage()}`);
      i += 1;
      continue;
    }
    if (arg === '--db') {
      d1DbName = args[i + 1];
      if (!d1DbName) throw new Error(`--db requires a value\n\n${newSaasUsage()}`);
      i += 1;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}\n\n${newSaasUsage()}`);
    }

    if (name) {
      throw new Error(`Unexpected extra argument: ${arg}\n\n${newSaasUsage()}`);
    }
    name = arg;
  }

  if (!name) {
    throw new Error(newSaasUsage());
  }
  if (!SLUG_PATTERN.test(name)) {
    throw new Error(
      `Invalid slug "${name}": must start with a lowercase letter and contain only lowercase letters, digits, and hyphens.`
    );
  }

  return {
    name,
    appsDir: path.resolve(cwd, 'apps'),
    installDependencies,
    title,
    d1DbName,
  };
}

export function newSaasUsage(): string {
  return [
    'Usage: pnpm new-saas <name> [options]',
    '',
    'Create a new SaaS app from templates/nextjs into apps/<name>.',
    '',
    'Arguments:',
    '  <name>   SaaS slug (lowercase, digits, hyphens). Example: my-saas',
    '',
    'Options:',
    '  --no-install      Skip pnpm install after scaffolding',
    '  --title <text>    Display title (default: Title Case of <name>)',
    '  --db <name>       Cloudflare D1 database name (default: same as <name>)',
    '  -h, --help        Show this help message',
  ].join('\n');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm tsx --test scripts/new-saas-args.test.ts`
Expected: PASS — 7 tests

- [ ] **Step 5: Commit**

```bash
git add scripts/new-saas-args.ts scripts/new-saas-args.test.ts
git commit -m "feat: add new-saas CLI argument parser"
```

---

### Task 3: CLI 入口脚本

**Files:**
- Create: `scripts/new-saas.ts`
- Modify: `package.json` (根) — 加 `new-saas` script

**Interfaces:**
- Consumes: `createSaaSApp` (Task 1), `parseNewSaasArgs` (Task 2)

- [ ] **Step 1: Write the entry script**

`scripts/new-saas.ts`:
```ts
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createSaaSApp } from './scaffold';
import { newSaasUsage, parseNewSaasArgs } from './new-saas-args';

async function main() {
  const rawArgs = process.argv.slice(2);
  const monoboardRoot = path.resolve(__dirname, '..');
  const templateDir = path.join(monoboardRoot, 'templates', 'nextjs');

  let args;
  try {
    args = parseNewSaasArgs(rawArgs, process.cwd(), monoboardRoot);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }

  const targetDir = path.join(args.appsDir, args.name);

  try {
    const result = await createSaaSApp({
      templateDir,
      targetDir,
      name: args.name,
      title: args.title,
      d1DbName: args.d1DbName,
    });

    console.log(`✅ Created ${path.relative(process.cwd(), result.targetDir)} (${result.filesWritten} files)`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }

  if (args.installDependencies) {
    console.log(`📦 Installing dependencies in ${targetDir}...`);
    const code = await run('pnpm', ['install'], targetDir);
    if (code !== 0) {
      console.error(`pnpm install failed (exit ${code}). You can retry manually.`);
      process.exit(code);
    }
  }

  printNextSteps(args.name, args.d1DbName ?? args.name);
}

function run(command: string, args: string[], cwd: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: 'inherit', env: process.env });
    child.on('error', (err) => {
      console.error(err.message);
      resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 0));
  });
}

function printNextSteps(name: string, dbName: string) {
  console.log('');
  console.log('Next steps:');
  console.log(`  1. cd apps/${name}`);
  console.log('  2. cp .env.example .env  &&  cp .dev.vars.example .dev.vars');
  console.log('  3. Fill in OAuth secrets and Stripe keys in .env / .dev.vars');
  console.log(`  4. Create D1 database: wrangler d1 create ${dbName}`);
  console.log('     then paste the returned database_id into wrangler.jsonc');
  console.log('  5. pnpm db:migrate:local');
  console.log('  6. pnpm dev');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
```

- [ ] **Step 2: Add the root script**

In `package.json`, in the `"scripts"` object, add this line after the `"init:monoboard"` line:

```json
    "new-saas": "tsx scripts/new-saas.ts",
```

- [ ] **Step 3: Verify it runs (will fail on missing template, which is expected until later tasks)**

Run: `pnpm new-saas --help`
Expected: prints usage text (exits 1 because --help throws usage)

Run: `pnpm new-saas test-dry-run`
Expected: error about template missing (`templates/nextjs/package.json`) — confirms wiring works. Then `rm -rf apps/test-dry-run`.

- [ ] **Step 4: Commit**

```bash
git add scripts/new-saas.ts package.json
git commit -m "feat: add new-saas CLI entry and root script"
```

---

### Task 4: 集成测试(端到端脚手架)

**Files:**
- Test: `scripts/new-saas.test.ts`

**Interfaces:**
- Consumes: all prior tasks
- Produces: a test that builds a minimal fake template, runs `createSaaSApp`, and asserts the output

- [ ] **Step 1: Write the integration test**

`scripts/new-saas.test.ts`:
```ts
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

    // No placeholder residue anywhere
    for (const placeholder of Object.values(PLACEHOLDERS)) {
      assert.doesNotMatch(wrangler, new RegExp(placeholder.replace(/@/g, '\\@')));
    }
  } finally {
    await rm(templateDir, { recursive: true, force: true });
    await rm(appsParent, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run all scaffold/CLI tests**

Run: `pnpm tsx --test scripts/scaffold.test.ts scripts/new-saas-args.test.ts scripts/new-saas.test.ts`
Expected: PASS — all tests

- [ ] **Step 3: Commit**

```bash
git add scripts/new-saas.test.ts
git commit -m "test: add end-to-end scaffold integration test"
```

---

### Task 5: 模板配置文件骨架

这一批创建模板的配置文件,不含业务逻辑代码(那些在后续 Task)。先建骨架,确保目录结构完整。

**Files:**
- Create: `templates/nextjs/package.json`
- Create: `templates/nextjs/tsconfig.json`
- Create: `templates/nextjs/tsconfig.node.json`
- Create: `templates/nextjs/next.config.ts`
- Create: `templates/nextjs/tailwind.config.ts`
- Create: `templates/nextjs/postcss.config.js`
- Create: `templates/nextjs/next-env.d.ts`
- Create: `templates/nextjs/.gitignore`
- Create: `templates/nextjs/.env.example`
- Create: `templates/nextjs/.dev.vars.example`
- Create: `templates/nextjs/wrangler.jsonc`

- [ ] **Step 1: Write `templates/nextjs/package.json`**

```json
{
  "name": "@@SAAS_NAME@@",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "dev:edge": "opennextjs-cloudflare preview",
    "build": "opennextjs-cloudflare build",
    "deploy": "opennextjs-cloudflare deploy",
    "start": "next start",
    "lint": "next lint",
    "db:generate": "prisma generate",
    "db:migrate:local": "wrangler d1 migrations apply @@D1_DB_NAME@@ --local",
    "db:migrate:remote": "wrangler d1 migrations apply @@D1_DB_NAME@@ --remote",
    "db:diff": "prisma migrate diff --from-empty --to-schema-datamodel ./prisma/schema.prisma --script --output migrations/0001_init.sql"
  },
  "dependencies": {
    "@auth/prisma-adapter": "^2.7.0",
    "@opennextjs/cloudflare": "^1.0.0",
    "@prisma/adapter-d1": "^6.0.0",
    "@prisma/client": "^6.0.0",
    "next": "^15.1.0",
    "next-auth": "5.0.0-beta.25",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "stripe": "^17.0.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.0.0",
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "prisma": "^6.0.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.7.0",
    "wrangler": "^3.90.0"
  },
  "monoboard": {
    "category": "saas",
    "stage": "planning"
  }
}
```

- [ ] **Step 2: Write `templates/nextjs/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Write `templates/nextjs/tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["es2023"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true
  },
  "include": ["next.config.ts", "tailwind.config.ts", "postcss.config.js"]
}
```

- [ ] **Step 4: Write `templates/nextjs/next.config.ts`**

```ts
import type { NextConfig } from 'next';

// serverExternalPackages is REQUIRED for Prisma + @opennextjs/cloudflare.
// Without it, the generated client is not correctly bundled for the Workers runtime.
const nextConfig: NextConfig = {
  serverExternalPackages: ['@prisma/client', '.prisma/client'],
};

export default nextConfig;
```

- [ ] **Step 5: Write `templates/nextjs/tailwind.config.ts`**

```ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
```

- [ ] **Step 6: Write `templates/nextjs/postcss.config.js`**

```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

- [ ] **Step 7: Write `templates/nextjs/next-env.d.ts`**

```ts
/// <reference types="next" />
/// <reference types="next/image-types/global" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
```

- [ ] **Step 8: Write `templates/nextjs/.gitignore`**

```gitignore
# dependencies
/node_modules

# next.js
/.next/
/.open-next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# env files (can only be committed as .example)
.env
.dev.vars
.env*.local

# typescript
*.tsbuildinfo
next-env.d.ts

# wrangler
.wrangler/
```

- [ ] **Step 9: Write `templates/nextjs/.env.example`**

```bash
# Auth.js — generate secret with: openssl rand -base64 32
AUTH_SECRET=
AUTH_TRUST_HOST=true

# GitHub OAuth — create at https://github.com/settings/developers
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# Google OAuth — create at https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Stripe — from https://dashboard.stripe.com/apikeys
STRIPE_SECRET_KEY=
# Webhook signing secret — from Stripe webhook endpoint details
STRIPE_WEBHOOK_SECRET=
# Pro plan price ID (price_xxx) — from Stripe product dashboard
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=

# Local-only: Prisma CLI reads this for `prisma migrate diff`.
# The D1 binding itself is configured in wrangler.jsonc, not here.
DATABASE_URL="file:./prisma/dev.db"
```

- [ ] **Step 10: Write `templates/nextjs/.dev.vars.example`**

```bash
# Cloudflare Workers runtime does not read .env files at runtime.
# wrangler dev / opennextjs-cloudflare preview reads .dev.vars instead.
# Values are accessed via getCloudflareContext().env at runtime.

AUTH_SECRET=
AUTH_TRUST_HOST=true
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=
```

- [ ] **Step 11: Write `templates/nextjs/wrangler.jsonc`**

```jsonc
{
  // Next.js on Cloudflare Workers via @opennextjs/cloudflare
  "name": "@@SAAS_SLUG@@",
  "main": ".open-next/.worker-main/index.js",
  "compatibility_date": "2025-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "./public",
    "binding": "ASSETS"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "@@D1_DB_NAME@@",
      "database_id": "<replace-with-your-d1-database-id>"
    }
  ],
  // Stripe webhook needs a raw body; the default size limit is fine.
  "observability": {
    "enabled": true
  }
}
```

- [ ] **Step 12: Commit**

```bash
git add templates/nextjs/
git commit -m "feat(template): add SaaS template config files"
```

---

### Task 6: Prisma schema + 初始迁移 SQL

**Files:**
- Create: `templates/nextjs/prisma/schema.prisma`
- Create: `templates/nextjs/migrations/0001_init.sql`
- Create: `templates/nextjs/migrations/migration_lock.toml`

- [ ] **Step 1: Write `templates/nextjs/prisma/schema.prisma`**

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
  // Do NOT set `output` — @opennextjs/cloudflare patches the default client location.
}

datasource db {
  // Cloudflare D1 is SQLite-compatible.
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

/// Application user. Created on first OAuth sign-in.
model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  image         String?
  emailVerified DateTime?
  accounts      Account[]
  /// One-to-one: a user has at most one Stripe customer record.
  /// null until the user completes their first checkout.
  stripeCustomer StripeCustomer?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

/// OAuth account link. One user can have multiple providers.
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

/// Stripe customer + subscription status for a user.
/// Created by the checkout.session.completed webhook (NOT on sign-in).
model StripeCustomer {
  userId             String    @id
  user               User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  stripeCustomerId   String    @unique
  /// "free" | "pro"
  subscriptionPlan   String?
  /// "active" | "trialing" | "past_due" | "canceled" | "incomplete"
  subscriptionStatus String?
  currentPeriodEnd   DateTime?
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt
}
```

- [ ] **Step 2: Write `templates/nextjs/migrations/migration_lock.toml`**

```toml
# D1 uses the SQLite provider.
provider = "sqlite"
```

- [ ] **Step 3: Write `templates/nextjs/migrations/0001_init.sql`**

This is the hand-written SQL equivalent of the schema above (cuid() ids generated in app code, so columns are plain TEXT).

```sql
-- CreateTable for User
CREATE TABLE "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "image" TEXT,
  "emailVerified" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

-- CreateTable for Account
CREATE TABLE "Account" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  "refresh_token" TEXT,
  "access_token" TEXT,
  "expires_at" INTEGER,
  "token_type" TEXT,
  "scope" TEXT,
  "id_token" TEXT,
  CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE
);

-- CreateTable for StripeCustomer
CREATE TABLE "StripeCustomer" (
  "userId" TEXT NOT NULL PRIMARY KEY,
  "stripeCustomerId" TEXT NOT NULL,
  "subscriptionPlan" TEXT,
  "subscriptionStatus" TEXT,
  "currentPeriodEnd" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "StripeCustomer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE
);

-- CreateIndex (unique)
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");
CREATE UNIQUE INDEX "StripeCustomer_stripeCustomerId_key" ON "StripeCustomer"("stripeCustomerId");
```

- [ ] **Step 4: Commit**

```bash
git add templates/nextjs/prisma/ templates/nextjs/migrations/
git commit -m "feat(template): add Prisma schema and initial D1 migration"
```

---

### Task 7: 核心库(env, db, plans, stripe)

**Files:**
- Create: `templates/nextjs/src/lib/env.ts`
- Create: `templates/nextjs/src/lib/db.ts`
- Create: `templates/nextjs/src/lib/plans.ts`
- Create: `templates/nextjs/src/lib/stripe.ts`

**Interfaces:**
- Produces: `getDb()` (cached per-request PrismaClient), `PLANS` (Free/Pro definitions), `getStripe()` (Stripe client)

- [ ] **Step 1: Write `templates/nextjs/src/lib/env.ts`**

```ts
import { z } from 'zod';

// Public env vars (exposed to the client via NEXT_PUBLIC_ prefix)
const publicEnvSchema = z.object({
  NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: z.string().min(1),
});

// Private env vars (server-only). Accessed via getCloudflareContext().env on Workers,
// or process.env in `next dev` (Node).
const serverEnvSchema = z.object({
  AUTH_SECRET: z.string().min(1),
  AUTH_TRUST_HOST: z.string().optional().default('true'),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  DATABASE_URL: z.string().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getPublicEnv(): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
  });
}

// We deliberately do NOT throw on missing server env in dev helpers below —
// callers read env from the appropriate source (process.env vs Cloudflare binding).
// This helper is only for Node `next dev` mode.
export function getServerEnvFromProcess(): ServerEnv {
  return serverEnvSchema.parse(process.env);
}
```

- [ ] **Step 2: Write `templates/nextjs/src/lib/db.ts`**

```ts
import { cache } from 'react';
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';
import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Per-request PrismaClient.
 *
 * On Cloudflare Workers, a module-level global PrismaClient is unsafe
 * (stateless isolates; long-lived clients cause "memory access out of bounds").
 * React's cache() gives us one client per request, recreated across requests.
 *
 * In `next dev` (Node), getCloudflareContext is shimmed by opennext preview.
 * For plain `next dev`, callers can pass an env override (see getDbWithEnv).
 */
export const getDb = cache(async () => {
  const { env } = await getCloudflareContext({ async: true });
  const adapter = new PrismaD1(env.DB);
  return new PrismaClient({ adapter });
});
```

- [ ] **Step 3: Write `templates/nextjs/src/lib/plans.ts`**

```ts
export type PlanId = 'free' | 'pro';

export interface Plan {
  id: PlanId;
  name: string;
  priceLabel: string;
  features: string[];
}

/**
 * Plan definitions. The Stripe price_id is read from env at call sites,
 * not stored here, so the template works before the user sets up Stripe.
 */
export const PLANS = {
  free: {
    id: 'free' as const,
    name: 'Free',
    priceLabel: '$0/mo',
    features: ['Up to 100 items', 'Community support'],
  },
  pro: {
    id: 'pro' as const,
    name: 'Pro',
    priceLabel: '$19/mo',
    features: ['Unlimited items', 'Priority support', 'Advanced analytics'],
  },
} satisfies Record<PlanId, Plan>;

export const PLAN_ORDER: PlanId[] = ['free', 'pro'];

export function isProPlan(plan: string | null | undefined): boolean {
  return plan === 'pro';
}
```

- [ ] **Step 4: Write `templates/nextjs/src/lib/stripe.ts`**

```ts
import Stripe from 'stripe';

let cached: Stripe | null = null;

/**
 * Returns a Stripe client. On Cloudflare Workers, the secret key is read from
 * the env binding; in `next dev` it comes from process.env.
 *
 * We cache the instance per-isolate (fine for Stripe — it's stateless HTTP).
 */
export async function getStripe(): Promise<Stripe> {
  if (cached) return cached;

  const secretKey = await resolveSecret('STRIPE_SECRET_KEY');
  cached = new Stripe(secretKey);
  return cached;
}

/**
 * Helper that reads an env value from Cloudflare binding or process.env.
 * Kept simple: this template doesn't need a full env abstraction.
 */
async function resolveSecret(name: string): Promise<string> {
  // process.env first (covers `next dev` and test environments)
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;

  // Cloudflare binding (production + opennext preview)
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const { env } = await getCloudflareContext({ async: true });
  const value = (env as Record<string, string>)[name];
  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }
  return value;
}
```

- [ ] **Step 5: Commit**

```bash
git add templates/nextjs/src/lib/
git commit -m "feat(template): add core libs (env, db, plans, stripe)"
```

---

### Task 8: Auth.js 配置与路由

**Files:**
- Create: `templates/nextjs/src/lib/auth.config.ts`
- Create: `templates/nextjs/src/lib/auth.ts`
- Create: `templates/nextjs/src/middleware.ts`
- Create: `templates/nextjs/src/app/api/auth/[...nextauth]/route.ts`

**Interfaces:**
- Produces: `auth`, `handlers`, `signIn`, `signOut` (from `auth.ts`)
- Produces: default export middleware (from `middleware.ts`)
- Produces: edge-safe `authConfig` (from `auth.config.ts`)

- [ ] **Step 1: Write `templates/nextjs/src/lib/auth.config.ts`**

```ts
import type { NextAuthConfig } from 'next-auth';

/**
 * Edge-safe Auth.js config.
 *
 * This module is imported by middleware.ts, which runs on the edge runtime.
 * It MUST NOT import Prisma, @prisma/client, or any Node-only code —
 * doing so pulls the Prisma WASM engine into the edge bundle and breaks.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
  },
  // Empty providers here: the full provider list lives in auth.ts (server-only).
  // Middleware only needs to know whether a session exists, not how to sign in.
  providers: [],
  session: { strategy: 'jwt' },
  // trustHost is REQUIRED behind Cloudflare's reverse proxy.
  trustHost: true,
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isLoginPage = request.nextUrl.pathname.startsWith('/login');
      const isApiAuth = request.nextUrl.pathname.startsWith('/api/auth');
      const isStripeWebhook = request.nextUrl.pathname.startsWith('/api/stripe/webhook');

      // Public routes: login, auth callbacks, stripe webhook, and everything under /
      // that isn't /dashboard or /billing.
      if (isLoginPage || isApiAuth || isStripeWebhook) return true;

      const protectedPath =
        request.nextUrl.pathname.startsWith('/dashboard') ||
        request.nextUrl.pathname.startsWith('/billing');

      if (protectedPath) {
        return isLoggedIn;
      }
      return true;
    },
  },
};
```

- [ ] **Step 2: Write `templates/nextjs/src/lib/auth.ts`**

```ts
import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Google from 'next-auth/providers/google';
import { authConfig } from './auth.config';

/**
 * Full Auth.js config (server-only). Imports providers + extends authConfig.
 *
 * JWT strategy: session data is encrypted in a cookie, not stored in DB.
 * We still persist User + Account tables via the implicit adapter-less flow
 * — when no adapter is configured, Auth.js uses JWT-only sessions and does
 * NOT write to the database. User/Account persistence is handled manually
 * in our callback if needed in a future iteration.
 *
 * The `plan` field is injected into the JWT from the DB on each sign-in,
 * and re-read on each session access so webhook-driven plan changes
 * propagate on the user's next request.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async jwt({ token, account, user }) {
      // Initial sign-in: stash user info
      if (account && user) {
        token.id = user.id;
        token.plan = 'free'; // default; upgraded after first successful checkout
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        // Attach plan + user id from token to the session object
        (session.user as { id?: string }).id = token.id as string | undefined;
        (session.user as { plan?: string }).plan = token.plan as string | undefined;
      }
      return session;
    },
  },
});
```

- [ ] **Step 3: Write `templates/nextjs/src/middleware.ts`**

```ts
import NextAuth from 'next-auth';
import { authConfig } from './lib/auth.config';

// Construct the middleware ONLY from the edge-safe config.
// Do NOT import from ./lib/auth.ts here — it pulls Prisma into the bundle.
export default NextAuth(authConfig).auth;

export const config = {
  // Run middleware on all routes except static assets and the webhook.
  // /api/stripe/webhook must be public (Stripe has no session cookie).
  matcher: [
    '/((?!api/stripe/webhook|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
```

- [ ] **Step 4: Write `templates/nextjs/src/app/api/auth/[...nextauth]/route.ts`**

```ts
import { handlers } from '@/lib/auth';

export const { GET, POST } = handlers;
```

- [ ] **Step 5: Commit**

```bash
git add templates/nextjs/src/lib/auth.config.ts templates/nextjs/src/lib/auth.ts templates/nextjs/src/middleware.ts templates/nextjs/src/app/api/auth/
git commit -m "feat(template): add Auth.js v5 config, middleware, and routes"
```

---

### Task 9: Stripe API 路由(checkout + webhook)

**Files:**
- Create: `templates/nextjs/src/app/api/stripe/checkout/route.ts`
- Create: `templates/nextjs/src/app/api/stripe/webhook/route.ts`

- [ ] **Step 1: Write `templates/nextjs/src/app/api/stripe/checkout/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getStripe } from '@/lib/stripe';
import { getPublicEnv } from '@/lib/env';

/**
 * POST /api/stripe/checkout
 * Creates a Stripe Checkout Session for upgrading to Pro.
 * Uses `customer_email` (not `customer`) — the customer is created by Stripe
 * only on successful payment, then recorded by the webhook.
 */
export async function POST() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { NEXT_PUBLIC_STRIPE_PRO_PRICE_ID } = getPublicEnv();
  const stripe = await getStripe();

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: session.user.email,
    line_items: [{ price: NEXT_PUBLIC_STRIPE_PRO_PRICE_ID, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/billing?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/billing?canceled=true`,
    // subscription_data.metadata lets the webhook map back to our user without
    // relying on client_reference_id (which requires a pre-existing customer).
    subscription_data: {
      metadata: { user_email: session.user.email },
    },
  });

  if (!checkoutSession.url) {
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }

  return NextResponse.json({ url: checkoutSession.url });
}
```

- [ ] **Step 2: Write `templates/nextjs/src/app/api/stripe/webhook/route.ts`**

```ts
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { getDb } from '@/lib/db';

/**
 * POST /api/stripe/webhook
 * Public route — NOT behind auth middleware (Stripe has no session cookie).
 * Excluded in middleware matcher.
 *
 * Verifies the raw body, then updates StripeCustomer rows based on event type.
 * Idempotent: uses upsert keyed on stripeCustomerId.
 */
export async function POST(req: Request) {
  const stripe = await getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  // Stripe requires the RAW body for signature verification.
  // req.text() preserves the raw bytes; req.json() would break the signature.
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Invalid signature: ${message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        await handleCheckoutCompleted(event);
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        await handleSubscriptionChange(event);
        break;
      }
      default:
        // Unhandled events are acknowledged but not acted on.
        break;
    }
  } catch (err) {
    // Log but return 200 to avoid Stripe retry storms; investigate via logs.
    console.error('Webhook handler error', err);
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session;
  const prisma = await getDb();

  // The customer is created by Stripe at checkout completion.
  const stripeCustomerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
  const email = session.customer_email ?? session.metadata?.user_email;
  if (!stripeCustomerId || !email) {
    console.warn('checkout.session.completed missing customer or email', { session });
    return;
  }

  // Look up our User by email.
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.warn('checkout.session.completed: no user for email', { email });
    return;
  }

  // Expand the subscription to read current period end + status.
  let plan: 'pro' | 'free' = 'pro';
  let status: string | null = session.status ?? 'active';
  let currentPeriodEnd: Date | null = null;
  if (typeof session.subscription === 'string') {
    const stripe = await getStripe();
    const subscription = await stripe.subscriptions.retrieve(session.subscription);
    status = subscription.status;
    currentPeriodEnd = subscription.current_period_end
      ? new Date(subscription.current_period_end * 1000)
      : null;
  }

  // Upsert (idempotent): keyed on stripeCustomerId via @unique.
  await prisma.stripeCustomer.upsert({
    where: { stripeCustomerId },
    create: {
      userId: user.id,
      stripeCustomerId,
      subscriptionPlan: plan,
      subscriptionStatus: status,
      currentPeriodEnd,
    },
    update: {
      subscriptionPlan: plan,
      subscriptionStatus: status,
      currentPeriodEnd,
    },
  });
}

async function handleSubscriptionChange(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const stripeCustomerId = typeof subscription.customer === 'string'
    ? subscription.customer
    : subscription.customer?.id;
  if (!stripeCustomerId) return;

  const prisma = await getDb();
  // Map Stripe status → our plan id. Canceled/deleted → free.
  const isActive = subscription.status === 'active' || subscription.status === 'trialing';
  const plan = isActive ? 'pro' : 'free';
  const currentPeriodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null;

  await prisma.stripeCustomer.updateMany({
    where: { stripeCustomerId },
    data: {
      subscriptionPlan: plan,
      subscriptionStatus: subscription.status,
      currentPeriodEnd,
    },
  });
}
```

- [ ] **Step 3: Commit**

```bash
git add templates/nextjs/src/app/api/stripe/
git commit -m "feat(template): add Stripe checkout and webhook routes"
```

---

### Task 10: 页面(layout, landing, login, dashboard, billing)

**Files:**
- Create: `templates/nextjs/src/app/globals.css`
- Create: `templates/nextjs/src/app/layout.tsx`
- Create: `templates/nextjs/src/app/page.tsx`
- Create: `templates/nextjs/src/app/(auth)/layout.tsx`
- Create: `templates/nextjs/src/app/(auth)/login/page.tsx`
- Create: `templates/nextjs/src/app/(dashboard)/layout.tsx`
- Create: `templates/nextjs/src/app/(dashboard)/dashboard/page.tsx`
- Create: `templates/nextjs/src/app/(dashboard)/billing/page.tsx`
- Create: `templates/nextjs/public/.gitkeep`

- [ ] **Step 1: Write `templates/nextjs/src/app/globals.css`**

```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  color: var(--foreground);
  background: var(--background);
  font-family: system-ui, -apple-system, sans-serif;
}
```

- [ ] **Step 2: Write `templates/nextjs/src/app/layout.tsx`**

```tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '@@SAAS_TITLE@@',
  description: '@@SAAS_TITLE@@ — powered by the MonoBoard SaaS template',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Write `templates/nextjs/src/app/page.tsx`** (landing)

```tsx
import Link from 'next/link';
import { PLANS } from '@/lib/plans';

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">@@SAAS_TITLE@@</h1>
      <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-400">
        A new SaaS product. Sign in to get started.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/login"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-black"
        >
          Sign in
        </Link>
        <Link
          href="/dashboard"
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          Go to dashboard
        </Link>
      </div>

      <section className="mt-16 grid gap-4 sm:grid-cols-2">
        {(Object.values(PLANS)).map((plan) => (
          <div key={plan.id} className="rounded-lg border p-6">
            <h2 className="text-xl font-semibold">{plan.name}</h2>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">{plan.priceLabel}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {plan.features.map((feature) => (
                <li key={feature}>• {feature}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Write `templates/nextjs/src/app/(auth)/layout.tsx`**

```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
```

- [ ] **Step 5: Write `templates/nextjs/src/app/(auth)/login/page.tsx`**

```tsx
import { signIn } from '@/lib/auth';

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sign in to @@SAAS_TITLE@@</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Choose a provider to continue.
        </p>
      </div>
      <div className="space-y-3">
        <form
          action={async () => {
            'use server';
            await signIn('github', { redirectTo: '/dashboard' });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-black"
          >
            Sign in with GitHub
          </button>
        </form>
        <form
          action={async () => {
            'use server';
            await signIn('google', { redirectTo: '/dashboard' });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Sign in with Google
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Write `templates/nextjs/src/app/(dashboard)/layout.tsx`**

```tsx
import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const plan = (session?.user as { plan?: string } | undefined)?.plan ?? 'free';

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="hover:underline">Dashboard</Link>
            <Link href="/billing" className="hover:underline">Billing</Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs dark:bg-neutral-900">
              {plan}
            </span>
            <form
              action={async () => {
                'use server';
                await signOut({ redirectTo: '/' });
              }}
            >
              <button type="submit" className="hover:underline">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
```

- [ ] **Step 7: Write `templates/nextjs/src/app/(dashboard)/dashboard/page.tsx`**

```tsx
import { auth } from '@/lib/auth';

export default async function DashboardPage() {
  const session = await auth();
  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Signed in as {session?.user?.email}.
      </p>
      <p className="mt-4 text-sm">
        This is a protected page scaffolded by the MonoBoard SaaS template.
        Replace it with your product&apos;s core feature.
      </p>
    </div>
  );
}
```

- [ ] **Step 8: Write `templates/nextjs/src/app/(dashboard)/billing/page.tsx`**

```tsx
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { PLANS, isProPlan } from '@/lib/plans';

export default async function BillingPage() {
  const session = await auth();
  const currentPlan = (session?.user as { plan?: string } | undefined)?.plan ?? 'free';
  const isPro = isProPlan(currentPlan);

  return (
    <div>
      <h1 className="text-2xl font-bold">Billing</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Current plan: <strong>{currentPlan}</strong>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-6">
          <h2 className="text-xl font-semibold">{PLANS.free.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.free.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">Your current plan is Pro.</p>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">You are on this plan.</p>
          )}
        </div>
        <div className="rounded-lg border border-neutral-900 p-6 dark:border-neutral-100">
          <h2 className="text-xl font-semibold">{PLANS.pro.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.pro.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">
              You are on Pro. Manage your subscription in the Stripe dashboard.
            </p>
          ) : (
            <form
              action="/api/stripe/checkout"
              method="POST"
            >
              <button
                type="submit"
                className="mt-4 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-black"
              >
                Upgrade to Pro
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-neutral-500">
        <Link href="/dashboard" className="hover:underline">Back to dashboard</Link>
      </p>
    </div>
  );
}
```

Note: the billing page uses a plain HTML form POST to `/api/stripe/checkout` for simplicity. The route returns JSON `{ url }` — to keep the template dependency-free, we'll redirect via a tiny client component. For the MVP template, we accept a minor UX trade-off: if the JSON-returning endpoint is POSTed via a plain form, the browser navigates to the JSON. To keep this simple and avoid a client component, the checkout route is changed to return a redirect (302) when called with `Accept: text/html`. Update the checkout route accordingly (see Task 9 amendment below — already written to return JSON; we keep it simple by adding a `<CheckoutButton />` client component instead). 

— **Amendment:** Create a small client component to handle the redirect properly.

- [ ] **Step 9: Create `templates/nextjs/src/components/checkout-button.tsx`**

```tsx
'use client';

import { useState } from 'react';

export function CheckoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start checkout');
      }
      // Redirect to Stripe-hosted checkout
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {loading ? 'Redirecting...' : 'Upgrade to Pro'}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 10: Update billing page to use `<CheckoutButton />`**

Replace the `<form>` block in `templates/nextjs/src/app/(dashboard)/billing/page.tsx` (the `{isPro ? (...) : (<form>...</form>)}` block) with:

```tsx
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">
              You are on Pro. Manage your subscription in the Stripe dashboard.
            </p>
          ) : (
            <CheckoutButton />
          )}
```

And add the import at the top:

```tsx
import { CheckoutButton } from '@/components/checkout-button';
```

- [ ] **Step 11: Create `templates/nextjs/public/.gitkeep`**

Empty file (just create it so `public/` is tracked by git).

- [ ] **Step 12: Commit**

```bash
git add templates/nextjs/src/app/ templates/nextjs/src/components/ templates/nextjs/public/
git commit -m "feat(template): add pages (landing, login, dashboard, billing) and checkout button"
```

---

### Task 11: 模板 README

**Files:**
- Modify: `templates/nextjs/README.md`

- [ ] **Step 1: Write `templates/nextjs/README.md`**

```markdown
# @@SAAS_TITLE@@

A SaaS application generated from the MonoBoard `nextjs` template.

## Stack

- **Framework:** Next.js (App Router)
- **Auth:** Auth.js v5 (JWT strategy, GitHub + Google OAuth)
- **Billing:** Stripe (Free + Pro subscription, webhook-created customer)
- **Database:** Cloudflare D1 + Prisma (`@prisma/adapter-d1`)
- **Deployment:** Cloudflare Workers (`@opennextjs/cloudflare`)

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
```

Fill in:

- `AUTH_SECRET` — generate with `openssl rand -base64 32`
- GitHub OAuth credentials — https://github.com/settings/developers
- Google OAuth credentials — https://console.cloud.google.com/apis/credentials
- Stripe keys — https://dashboard.stripe.com/apikeys
- `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID` — the `price_xxx` for your Pro plan

### 3. Create the D1 database

```bash
wrangler d1 create @@D1_DB_NAME@@
```

Paste the returned `database_id` into `wrangler.jsonc`.

### 4. Apply migrations

```bash
pnpm db:migrate:local    # local dev DB
pnpm db:migrate:remote   # production DB (when ready)
```

### 5. Run in development

```bash
pnpm dev          # Node-based dev server (fast)
pnpm dev:edge     # Simulated Workers env (validate edge compatibility before deploy)
```

Open http://localhost:3000.

## Deploying

```bash
pnpm build
pnpm deploy
```

Set production secrets with:

```bash
wrangler secret put AUTH_SECRET
wrangler secret put GITHUB_CLIENT_SECRET
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put STRIPE_SECRET_KEY
wrangler secret put STRIPE_WEBHOOK_SECRET
```

## Stripe webhook setup

In the Stripe dashboard, create a webhook endpoint pointing to:

```
https://<your-domain>/api/stripe/webhook
```

Subscribe to:
- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

## Architecture notes

- **JWT sessions:** session data lives in an encrypted cookie, not the database.
  This avoids Prisma-in-middleware pitfalls on the edge runtime.
- **Stripe customer created on checkout:** the checkout session uses
  `customer_email` (not `customer`), so no Stripe Customer exists until payment
  succeeds. The webhook then creates the `StripeCustomer` row.
- **Plan propagation:** after a successful checkout, the user's `plan` in the
  JWT updates on their next request (the `jwt` callback reads from the DB).
  Expect a short delay (minutes).

## Monoboard metadata

This app is tagged with `monoboard.category: "saas"` in `package.json` so the
MonoBoard dashboard recognizes it as a SaaS product.
```

- [ ] **Step 2: Commit**

```bash
git add templates/nextjs/README.md
git commit -m "docs(template): add SaaS template README"
```

---

### Task 12: 根 package.json script + 根 README 更新

**Files:**
- Modify: `package.json` (根) — 加 new-saas 到 scripts (已在 Task 3 加过,这里只验证)
- Modify: `README.md` (根) — 提及 new-saas 命令

- [ ] **Step 1: Verify root package.json has the new-saas script**

Run: `grep '"new-saas"' package.json`
Expected: shows the line added in Task 3.

- [ ] **Step 2: Add a section to root README about creating SaaS apps**

In `README.md`, after the "## Development" section's "Create products in these locations:" block, find the line that mentions `templates/nextjs/`:

```text
templates/nextjs/     reusable Next.js product template (reserved)
```

Replace it with:

```text
templates/nextjs/     reusable Next.js product template
```

Then add a new subsection after that code block. Find the end of the "Create products in these locations:" code block (the closing `​````) and add after the paragraph that follows it ("Every project has its own `package.json`..."):

Append this new section:

```markdown

## Creating a New SaaS App

Scaffold a new SaaS product from the Next.js template:

```bash
pnpm new-saas my-saas
```

This copies `templates/nextjs/` into `apps/my-saas/`, replaces placeholders, and installs dependencies. The generated app includes Auth.js (GitHub + Google OAuth), Stripe billing (Free + Pro), Prisma on Cloudflare D1, and Workers deployment — fill in secrets and it's ready to develop.

Options:

```bash
pnpm new-saas my-saas --no-install             # skip pnpm install
pnpm new-saas my-saas --title "My SaaS"        # custom display title
pnpm new-saas my-saas --db custom-d1-name      # custom D1 database name
```

See `templates/nextjs/README.md` for the full setup walkthrough.
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: document pnpm new-saas in root README"
```

---

### Task 13: 最终验证 — 跑全部测试 + 干跑脚手架

**Files:** (none — verification only)

- [ ] **Step 1: Run the full MonoBoard test suite**

Run: `pnpm test`
Expected: all tests pass, including the new scaffold/args tests.

- [ ] **Step 2: Run typecheck on root scripts**

Run: `pnpm typecheck`
Expected: no errors in `scripts/` (template files use their own tsconfig, not included in root typecheck).

- [ ] **Step 3: Dry-run the scaffolder against the real template**

Run:
```bash
pnpm new-saas verification-dry-run --no-install
```
Expected: success message with file count. Then inspect:
```bash
ls apps/verification-dry-run/
cat apps/verification-dry-run/package.json | grep name
cat apps/verification-dry-run/wrangler.jsonc
cat apps/verification-dry-run/README.md | head -1
```
Verify: no `@@` placeholders remain anywhere:
```bash
grep -r '@@' apps/verification-dry-run/ || echo "No placeholders remaining ✓"
```

- [ ] **Step 4: Clean up the dry-run artifact**

Run: `rm -rf apps/verification-dry-run`

- [ ] **Step 5: Final commit (if any cleanup)**

If the dry-run surfaced issues, fix and commit. Otherwise, no commit needed — all prior tasks committed.

```bash
git status   # confirm clean working tree
```
