import path from 'path';

export interface InitArgs {
  targetRepo: string;
  installDependencies: boolean;
}

export function parseInitArgs(args: string[], cwd: string): InitArgs {
  let installDependencies = true;
  let targetRepo = cwd;

  for (const arg of args) {
    if (arg === '--no-install') {
      installDependencies = false;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      throw new Error(usage());
    }

    if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}\n\n${usage()}`);
    }

    targetRepo = arg;
  }

  return {
    targetRepo: path.resolve(targetRepo),
    installDependencies,
  };
}

export function usage(): string {
  return [
    'Usage: monoboard init [options] [target-repo]',
    '',
    'Options:',
    '  --no-install  Create .monoboard files without installing dependencies',
    '  -h, --help    Show this help message',
  ].join('\n');
}
