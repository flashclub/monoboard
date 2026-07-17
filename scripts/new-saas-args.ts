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

  const result: NewSaasArgs = {
    name,
    appsDir: path.resolve(cwd, 'apps'),
    installDependencies,
  };
  if (title !== undefined) result.title = title;
  if (d1DbName !== undefined) result.d1DbName = d1DbName;
  return result;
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
