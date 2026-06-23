#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDir, '..');
const args = process.argv.slice(2);
const command = args[0];

if (!command || command === 'init') {
  runInit(args.slice(1));
} else if (command === 'start') {
  runStart(args.slice(1)).catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
} else {
  console.error(`Unknown command: ${command}`);
  console.error('Usage:');
  console.error('  monoboard init [target-repo]   Install MonoBoard into a repo');
  console.error('  monoboard start                 Launch the dashboard (single port)');
  process.exit(1);
}

function runInit(initArgs) {
  const child = spawn(process.execPath, ['--import', 'tsx', resolve(projectRoot, 'scripts/init.ts'), ...initArgs], {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: process.env,
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    process.exit(code || 0);
  });
}

async function runStart(startArgs) {
  // Resolve the installed app root from .monoboard/monoboard.config.json in cwd,
  // falling back to the current package (running from source).
  const configPath = join(process.cwd(), '.monoboard', 'monoboard.config.json');
  let appRoot = projectRoot;
  let targetRepo = process.env.MONOBOARD_TARGET_REPO || process.cwd();

  if (existsSync(configPath)) {
    const config = JSON.parse(await readFile(configPath, 'utf8'));
    appRoot = config.appRoot;
    targetRepo = config.targetRepo || targetRepo;
  } else if (!process.env.MONOBOARD_TARGET_REPO) {
    throw new Error(
      'No MonoBoard installation found in this directory. Run `monoboard init` first, or set MONOBOARD_TARGET_REPO.',
    );
  }

  const child = spawn(process.execPath, ['--import', 'tsx', resolve(appRoot, 'server/index.ts'), ...startArgs], {
    cwd: appRoot,
    stdio: 'inherit',
    env: { ...process.env, MONOBOARD_TARGET_REPO: targetRepo },
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    process.exit(code || 0);
  });
}
