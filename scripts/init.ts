import path from 'path';
import { installMonoBoard } from './installer';
import { parseInitArgs, usage } from './initArgs';

async function main() {
  const rawArgs = process.argv.slice(2);
  if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
    console.log(usage());
    return;
  }

  const args = parseInitArgs(rawArgs, process.cwd());
  const sourceRoot = path.resolve(__dirname, '..');

  const result = await installMonoBoard({
    sourceRoot,
    targetRepo: args.targetRepo,
    installDependencies: args.installDependencies,
  });

  console.log(`MonoBoard installed at ${result.installRoot}`);
  console.log(`Start it with: ${result.startScriptPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
