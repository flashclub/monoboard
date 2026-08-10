import { constants } from 'fs';
import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';

export interface InstallMonoBoardOptions {
  sourceRoot: string;
  targetRepo: string;
  installDependencies?: boolean;
}

export interface InstallMonoBoardResult {
  installRoot: string;
  appRoot: string;
  configPath: string;
  startScriptPath: string;
}

const APP_ENTRIES = [
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig.json',
  'server',
  'scripts',
  'bin',
  'apps/dashboard',
  'README.md',
  'LICENSE',
] as const;

const IGNORED_NAMES = new Set([
  '.git',
  '.playwright-cli',
  'node_modules',
  'dist',
  'output',
]);

export async function installMonoBoard(
  options: InstallMonoBoardOptions
): Promise<InstallMonoBoardResult> {
  const sourceRoot = path.resolve(options.sourceRoot);
  const targetRepo = path.resolve(options.targetRepo);
  const installRoot = path.join(targetRepo, '.monoboard');
  const appRoot = path.join(installRoot, 'app');
  const configPath = path.join(installRoot, 'monoboard.config.json');
  const startScriptPath = path.join(installRoot, 'start.sh');

  await assertPnpmWorkspace(targetRepo);
  await fs.rm(appRoot, { recursive: true, force: true });
  await fs.mkdir(appRoot, { recursive: true });

  for (const entry of APP_ENTRIES) {
    const sourcePath = path.join(sourceRoot, entry);
    const destinationPath = path.join(appRoot, entry);

    if (!(await pathExists(sourcePath))) {
      continue;
    }

    await fs.mkdir(path.dirname(destinationPath), { recursive: true });
    await fs.cp(sourcePath, destinationPath, {
      recursive: true,
      filter: (item) => !shouldIgnore(item),
    });
  }

  await fs.writeFile(path.join(appRoot, 'pnpm-workspace.yaml'), 'packages:\n  - apps/dashboard\n');
  // npm does not publish project .npmrc files. Recreate the pnpm policy in the
  // isolated installation so esbuild can install its platform binary.
  await fs.writeFile(path.join(appRoot, '.npmrc'), 'onlyBuiltDependencies[]=esbuild\nengine-strict=true\n');

  const config = {
    targetRepo,
    appRoot,
    createdAt: new Date().toISOString(),
  };

  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
  await fs.writeFile(
    startScriptPath,
    createStartScript(targetRepo, appRoot)
  );
  await fs.chmod(startScriptPath, 0o755);

  if (options.installDependencies !== false) {
    await installDependencies(appRoot);
  }

  return {
    installRoot,
    appRoot,
    configPath,
    startScriptPath,
  };
}

function createStartScript(targetRepo: string, appRoot: string): string {
  return `#!/usr/bin/env bash
set -euo pipefail

APP_ROOT=${shellQuote(appRoot)}
export MONOBOARD_TARGET_REPO=${shellQuote(targetRepo)}
export MONOBOARD_CONFIG=${shellQuote(path.join(path.dirname(appRoot), 'monoboard.config.json'))}
BACKEND_PORT="\${PORT:-1709}"

cd "$APP_ROOT"

if [ ! -d "$APP_ROOT/node_modules" ] || [ ! -d "$APP_ROOT/apps/dashboard/node_modules" ]; then
  pnpm install
fi

# Build the dashboard once if the build output is missing (single-port production mode
# serves these files from the backend on the same port).
if [ ! -f "$APP_ROOT/apps/dashboard/dist/index.html" ]; then
  echo "🔨 Building MonoBoard dashboard..."
  pnpm build:dashboard
fi

# Single process: the backend serves the API + WebSocket + built UI on one port.
# pnpm/node must be on PATH (the user's own environment).
PORT="$BACKEND_PORT" exec pnpm start
`;
}

async function assertPnpmWorkspace(targetRepo: string): Promise<void> {
  const workspacePath = path.join(targetRepo, 'pnpm-workspace.yaml');
  try {
    await fs.access(workspacePath, constants.R_OK);
  } catch {
    throw new Error(`MonoBoard must be installed from a pnpm monorepo root with pnpm-workspace.yaml: ${targetRepo}`);
  }
}

async function installDependencies(appRoot: string): Promise<void> {
  await run('pnpm', ['install'], appRoot);
}

function run(command: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      env: process.env,
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${command} ${args.join(' ')} failed with exit code ${code}`));
    });
  });
}

function shouldIgnore(itemPath: string): boolean {
  const parts = itemPath.split(path.sep);
  const basename = parts[parts.length - 1];
  return (
    parts.some((part) => IGNORED_NAMES.has(part)) ||
    basename.endsWith('.test.ts') ||
    basename.endsWith('.test.tsx')
  );
}

async function pathExists(itemPath: string): Promise<boolean> {
  try {
    await fs.access(itemPath);
    return true;
  } catch {
    return false;
  }
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}
