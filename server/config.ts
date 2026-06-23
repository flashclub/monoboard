import { existsSync, readFileSync } from 'fs';
import path from 'path';

interface ResolveTargetRepoOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

interface MonoBoardConfig {
  targetRepo?: string;
}

export function resolveTargetRepo(options: ResolveTargetRepoOptions = {}): string {
  const cwd = options.cwd || process.cwd();
  const env = options.env || process.env;

  if (env.MONOBOARD_TARGET_REPO) {
    return path.resolve(env.MONOBOARD_TARGET_REPO);
  }

  if (env.TARGET_REPO) {
    return path.resolve(env.TARGET_REPO);
  }

  const configPath = findMonoBoardConfig(cwd, env.MONOBOARD_CONFIG);
  if (configPath) {
    const config = JSON.parse(readFileSync(configPath, 'utf8')) as MonoBoardConfig;
    if (config.targetRepo) {
      return path.resolve(config.targetRepo);
    }
  }

  return path.resolve(cwd);
}

function findMonoBoardConfig(cwd: string, explicitConfigPath?: string): string | undefined {
  if (explicitConfigPath) {
    const resolved = path.resolve(explicitConfigPath);
    return existsSync(resolved) ? resolved : undefined;
  }

  let current = path.resolve(cwd);
  for (let depth = 0; depth < 6; depth += 1) {
    const direct = path.join(current, 'monoboard.config.json');
    const nested = path.join(current, '.monoboard', 'monoboard.config.json');

    if (existsSync(direct)) {
      return direct;
    }

    if (existsSync(nested)) {
      return nested;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }

  return undefined;
}
