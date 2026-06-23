import fs from 'fs/promises';
import path from 'path';
import type { Workspace } from './workspaces';

export type Stack =
  | 'nextjs'
  | 'nuxt'
  | 'astro'
  | 'vite-spa'
  | 'hono'
  | 'worker'
  | 'static'
  | 'unknown';

export const STACK_LABELS: Record<Stack, string> = {
  nextjs: 'Next.js',
  nuxt: 'Nuxt',
  astro: 'Astro',
  'vite-spa': 'Vite SPA',
  hono: 'Hono',
  worker: 'Worker',
  static: 'Static',
  unknown: 'Unknown',
};

/** Deployment recipe per stack: how to build + what to deploy. */
export interface StackDeployInfo {
  /** Shell command(s) that build the deployable artifact, run in the workspace dir. Empty = no build. */
  buildCommands: string[];
  /** wrangler deploy arguments appended after `wrangler deploy`. */
  deployArgs: string[];
  /** Human-readable note shown when this stack is not directly deployable. */
  unsupported?: string;
}

/**
 * Per-stack deployment recipes. `buildCommands` use $PNPM (the resolved pnpm)
 * and run inside the workspace directory. For assets-backed stacks (vite-spa /
 * astro / static) a minimal wrangler.jsonc with SPA fallback is generated into
 * a temp location and referenced via --config, so the user project is untouched.
 *
 * `workerName` is interpolated by deploy.ts at script-generation time.
 */
export const STACK_DEPLOY_INFO: Record<Stack, StackDeployInfo> = {
  nextjs: {
    // OpenNext runs `next build` internally and emits .open-next/ with its own wrangler.jsonc.
    buildCommands: ['"$PNPM" dlx opennextjs-cloudflare'],
    deployArgs: ['deploy', '--config', './.open-next/wrangler.jsonc'],
  },
  'vite-spa': {
    buildCommands: ['"$PNPM" run build'],
    // deployArgs are augmented in deploy.ts with a generated temp wrangler.jsonc (assets + SPA fallback).
    deployArgs: ['deploy', '--config', '<temp-config>'],
  },
  astro: {
    buildCommands: ['"$PNPM" run build'],
    deployArgs: ['deploy', '--config', '<temp-config>'],
  },
  hono: {
    // Hono workers usually need no separate build; wrangler bundles the entry.
    buildCommands: [],
    deployArgs: ['deploy'],
  },
  worker: {
    buildCommands: [],
    deployArgs: ['deploy'],
  },
  static: {
    buildCommands: [],
    deployArgs: ['deploy', '--config', '<temp-config>'],
  },
  nuxt: {
    unsupported: 'Nuxt 部署到 Workers 暂未内置支持。请用 monoboard.stack 指定其他栈，或手动配置 Nitro cloudflare preset 后再部署。',
    buildCommands: [],
    deployArgs: [],
  },
  unknown: {
    unsupported: '无法识别该项目的技术栈。请在 package.json 中通过 monoboard.stack 显式声明（nextjs/nuxt/astro/vite-spa/hono/worker/static）。',
    buildCommands: [],
    deployArgs: [],
  },
};

// ─── Detection helpers ───────────────────────────────────────────

async function exists(dir: string, candidates: string[]): Promise<boolean> {
  for (const candidate of candidates) {
    try {
      await fs.stat(path.join(dir, candidate));
      return true;
    } catch {
      // try next
    }
  }
  return false;
}

interface PkgShape {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  monoboard?: { stack?: string };
}

async function readPkg(workspacePath: string): Promise<PkgShape> {
  try {
    return JSON.parse(await fs.readFile(path.join(workspacePath, 'package.json'), 'utf8'));
  } catch {
    return {};
  }
}

function hasDep(pkg: PkgShape, name: string | RegExp): boolean {
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  if (typeof name === 'string') return name in deps;
  return Object.keys(deps).some((key) => name.test(key));
}

/**
 * Auto-infer the tech stack from config files + dependencies. Order matters:
 * framework-specific configs win over a generic vite config (Remix/SvelteKit/
 * Astro all use Vite under the hood).
 */
export async function inferStack(workspace: Workspace): Promise<Stack> {
  const dir = workspace.path;
  const pkg = await readPkg(dir);

  if ((await exists(dir, ['next.config.js', 'next.config.mjs', 'next.config.ts'])) && hasDep(pkg, 'next')) {
    return 'nextjs';
  }
  if ((await exists(dir, ['nuxt.config.js', 'nuxt.config.mjs', 'nuxt.config.ts'])) && hasDep(pkg, 'nuxt')) {
    return 'nuxt';
  }
  if ((await exists(dir, ['astro.config.mjs', 'astro.config.js', 'astro.config.ts'])) || hasDep(pkg, 'astro')) {
    return 'astro';
  }
  if (hasDep(pkg, 'hono') || hasDep(pkg, /^@hono\//)) {
    return 'hono';
  }
  if (
    (await exists(dir, ['wrangler.toml', 'wrangler.jsonc', 'wrangler.json'])) &&
    hasDep(pkg, '@cloudflare/workers-types')
  ) {
    return 'worker';
  }
  // Vite SPA only if no SSR framework claimed it above.
  if ((await exists(dir, ['vite.config.js', 'vite.config.ts', 'vite.config.mjs'])) && hasDep(pkg, 'vite')) {
    return 'vite-spa';
  }
  if (await exists(dir, ['wrangler.toml', 'wrangler.jsonc', 'wrangler.json'])) {
    return 'worker';
  }
  if ((await exists(dir, ['index.html'])) && !hasDep(pkg, /^(next|nuxt|astro|vite|hono|@hono)/)) {
    return 'static';
  }
  return 'unknown';
}

/** Resolve stack: explicit `monoboard.stack` declaration wins, else auto-infer. */
export async function resolveStack(workspace: Workspace): Promise<Stack> {
  const declared = workspace.stack as Stack | undefined;
  if (declared && declared in STACK_LABELS) return declared;
  return inferStack(workspace);
}
