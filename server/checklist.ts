import fs from 'fs/promises';
import path from 'path';
import type { Workspace } from './workspaces';
import { resolveStack } from './stack';

// ─── Types ───────────────────────────────────────────────────────

export type Severity = 'high' | 'medium' | 'low';

export interface CheckItemDef {
  key: string;
  label: string;
  description: string;
  severity: Severity;
}

export interface Blocker {
  key: string;
  label: string;
  severity: Severity;
  action: string;
}

export interface Inspection {
  checks: Record<string, boolean>;
  progress: number;
  launchReadiness: { done: number; total: number; percent: number };
  blockers: Blocker[];
  /** Which category the inspection was evaluated against. */
  category: string;
  /** Resolved tech stack (explicit declaration or auto-inferred). */
  stack: string;
}

// ─── Categories ──────────────────────────────────────────────────

export const CATEGORY_LABELS: Record<string, string> = {
  api: 'API',
  saas: 'SaaS',
  library: 'Library',
  cli: 'CLI',
  app: 'App',
};

export function inferCategory(workspace: Workspace): string {
  const scripts = Object.keys(workspace.scripts);
  const rel = workspace.relativePath;

  if (scripts.includes('bin') || rel.startsWith('cli/') || rel.includes('/cli')) {
    return 'cli';
  }
  if (rel.startsWith('services/') || rel.includes('/api/') || rel.endsWith('-api')) {
    return 'api';
  }
  if (rel.startsWith('packages/') && !scripts.includes('dev') && !scripts.includes('start')) {
    return 'library';
  }
  if (workspace.deploy) {
    return 'saas';
  }
  if (rel.startsWith('apps/') || rel.startsWith('app/')) {
    return 'app';
  }
  return scripts.includes('dev') || scripts.includes('start') ? 'app' : 'library';
}

/** Resolve category: package.json `monoboard.category` wins, else auto-infer. */
export function resolveCategory(workspace: Workspace): string {
  return workspace.category || inferCategory(workspace);
}

// ─── Fixed checklist definitions ─────────────────────────────────

export const CHECKLIST_ITEMS: CheckItemDef[] = [
  { key: 'readme', label: 'README', description: '存在 README.md 或 README 文档', severity: 'medium' },
  { key: 'nameVersion', label: '包名与版本', description: 'package.json 含 name 与 version 字段', severity: 'medium' },
  { key: 'devScript', label: 'dev 启动脚本', description: 'package.json 的 scripts 含 dev 或 start', severity: 'high' },
  { key: 'buildScript', label: 'build 构建脚本', description: 'package.json 的 scripts 含 build', severity: 'high' },
  { key: 'testScript', label: 'test 测试脚本', description: 'package.json 的 scripts 含 test', severity: 'medium' },
  { key: 'lintScript', label: 'lint 检查脚本', description: 'package.json 的 scripts 含 lint', severity: 'low' },
  { key: 'envExample', label: '.env.example', description: '存在 .env.example 或 .env.sample 环境变量样例', severity: 'medium' },
  { key: 'tsconfig', label: '类型定义', description: '存在 tsconfig.json', severity: 'medium' },
  { key: 'license', label: 'LICENSE', description: '存在 LICENSE 许可文件', severity: 'low' },
  { key: 'entryFile', label: '入口文件', description: '存在 src/index.ts、index.ts 或 lib/index.ts', severity: 'high' },
  { key: 'deploy', label: '部署配置', description: '已配置 Cloudflare Workers 部署', severity: 'medium' },
  { key: 'bin', label: 'bin 字段', description: 'package.json 含 bin 字段（可执行入口）', severity: 'high' },
  { key: 'pricing', label: '定价页', description: '存在定价相关文件（pricing）', severity: 'medium' },
  { key: 'auth', label: '认证模块', description: '存在认证相关文件（auth/login）', severity: 'medium' },
];

const ITEM_MAP: Record<string, CheckItemDef> = Object.fromEntries(
  CHECKLIST_ITEMS.map((item) => [item.key, item]),
);

/** Items relevant to each category. Drives which checks run + the progress total. */
export const ITEMS_BY_CATEGORY: Record<string, string[]> = {
  api: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'lintScript', 'envExample', 'tsconfig', 'deploy'],
  saas: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'envExample', 'tsconfig', 'deploy', 'pricing', 'auth'],
  library: ['readme', 'nameVersion', 'buildScript', 'testScript', 'lintScript', 'tsconfig', 'license', 'entryFile'],
  cli: ['readme', 'nameVersion', 'bin', 'buildScript', 'testScript', 'tsconfig'],
  app: ['readme', 'nameVersion', 'devScript', 'buildScript', 'testScript', 'lintScript', 'envExample', 'tsconfig', 'deploy'],
};

/** Launch-readiness subset per category (the "must-have to ship" items). */
const LAUNCH_KEYS_BY_CATEGORY: Record<string, string[]> = {
  api: ['readme', 'nameVersion', 'buildScript', 'tsconfig', 'deploy'],
  saas: ['readme', 'nameVersion', 'buildScript', 'tsconfig', 'deploy', 'pricing', 'auth'],
  library: ['readme', 'nameVersion', 'entryFile', 'license'],
  cli: ['readme', 'nameVersion', 'bin', 'buildScript'],
  app: ['readme', 'nameVersion', 'buildScript', 'tsconfig', 'deploy'],
};

const BLOCKER_ACTIONS: Record<string, string> = {
  readme: '补充 README 文档。',
  nameVersion: '在 package.json 中填写 name 与 version。',
  devScript: '在 package.json 的 scripts 中补充 dev 或 start。',
  buildScript: '在 package.json 的 scripts 中补充 build。',
  testScript: '在 package.json 的 scripts 中补充 test。',
  lintScript: '在 package.json 的 scripts 中补充 lint。',
  envExample: '补充 .env.example 环境变量样例。',
  tsconfig: '补充 tsconfig.json 类型定义配置。',
  license: '补充 LICENSE 许可文件。',
  entryFile: '补充入口文件（src/index.ts / index.ts）。',
  deploy: '在 package.json 中配置 monoboard.deploy 部署目标。',
  bin: '在 package.json 中补充 bin 字段。',
  pricing: '补充定价相关文件。',
  auth: '补充认证相关文件。',
};

// ─── Detection ───────────────────────────────────────────────────

async function fileExists(dir: string, candidates: string[]): Promise<boolean> {
  for (const candidate of candidates) {
    try {
      const stat = await fs.stat(path.join(dir, candidate));
      if (stat.isFile() || stat.isDirectory()) return true;
    } catch {
      // try next candidate
    }
  }
  return false;
}

interface PkgShape {
  name?: string;
  version?: string;
  scripts?: Record<string, string>;
  bin?: unknown;
  monoboard?: { deploy?: unknown };
}

async function readPkg(workspacePath: string): Promise<PkgShape> {
  try {
    return JSON.parse(await fs.readFile(path.join(workspacePath, 'package.json'), 'utf8'));
  } catch {
    return {};
  }
}

/**
 * Run all detection rules for a workspace. Returns a map of check key -> pass/fail.
 * Detection is purely file/field existence — no manual toggles.
 */
export async function detectChecks(workspace: Workspace): Promise<Record<string, boolean>> {
  const dir = workspace.path;
  const pkg = await readPkg(dir);
  const scripts = pkg.scripts || {};
  const exists = (c: string[]) => fileExists(dir, c);

  const checks: Record<string, boolean> = {
    readme: await exists(['README.md', 'README', 'readme.md', 'README.MD']),
    nameVersion: Boolean(pkg.name && pkg.version),
    devScript: Boolean(scripts.dev || scripts.start),
    buildScript: Boolean(scripts.build),
    testScript: Boolean(scripts.test),
    lintScript: Boolean(scripts.lint),
    envExample: await exists(['.env.example', '.env.sample']),
    tsconfig: await exists(['tsconfig.json', 'tsconfig.build.json']),
    license: await exists(['LICENSE', 'LICENSE.md', 'license']),
    entryFile: await exists(['src/index.ts', 'src/index.tsx', 'index.ts', 'lib/index.ts', 'src/main.ts', 'src/mod.ts']),
    deploy: Boolean(workspace.deploy || pkg.monoboard?.deploy),
    bin: Boolean(pkg.bin),
    pricing: await exists(['pricing', 'app/pricing', 'src/pages/pricing', 'docs/pricing.md']),
    auth: await exists(['auth', 'src/auth', 'app/api/auth', 'lib/auth', 'src/login']),
  };

  return checks;
}

// ─── Aggregation (three layers, after nextjs-lab) ────────────────

export function computeProgress(checks: Record<string, boolean>, category: string): number {
  const keys = ITEMS_BY_CATEGORY[category] || [];
  if (keys.length === 0) return 0;
  const done = keys.filter((key) => checks[key]).length;
  return Math.round((done / keys.length) * 100);
}

export function computeLaunchReadiness(
  checks: Record<string, boolean>,
  category: string,
): { done: number; total: number; percent: number } {
  const keys = LAUNCH_KEYS_BY_CATEGORY[category] || [];
  const done = keys.filter((key) => checks[key]).length;
  const total = keys.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function computeBlockers(checks: Record<string, boolean>, category: string): Blocker[] {
  const keys = ITEMS_BY_CATEGORY[category] || [];
  return keys
    .filter((key) => !checks[key])
    .map((key) => {
      const def = ITEM_MAP[key];
      return {
        key,
        label: def?.label || key,
        severity: def?.severity || 'medium',
        action: BLOCKER_ACTIONS[key] || `补齐 ${def?.label || key}。`,
      };
    });
}

/** Full inspection for one workspace. */
export async function inspectWorkspace(workspace: Workspace): Promise<Inspection> {
  const category = resolveCategory(workspace);
  const [checks, stack] = await Promise.all([detectChecks(workspace), resolveStack(workspace)]);
  return {
    checks,
    progress: computeProgress(checks, category),
    launchReadiness: computeLaunchReadiness(checks, category),
    blockers: computeBlockers(checks, category),
    category,
    stack,
  };
}
