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

    const relativeTarget = path.relative(process.cwd(), result.targetDir) || result.targetDir;
    console.log(`✅ Created ${relativeTarget} (${result.filesWritten} files)`);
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

function run(command: string, runArgs: string[], cwd: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, runArgs, { cwd, stdio: 'inherit', env: process.env });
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
