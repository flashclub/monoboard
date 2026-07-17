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

function isTextFile(filePath: string): boolean {
  const ext = path.extname(filePath);
  if (TEXT_EXTENSIONS.has(ext)) return true;
  // Dotfiles like ".env.example", ".gitignore" — extname is ".example"/".gitignore"
  const base = path.basename(filePath);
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

  await fs.cp(resolvedTemplate, resolvedTarget, {
    recursive: true,
    filter: (src) => {
      const parts = src.split(path.sep);
      // Skip if any path segment is in SKIP_DIRS (so nested node_modules are skipped too).
      return !parts.some((part) => SKIP_DIRS.has(part));
    },
  });

  // Walk the copied tree and replace placeholders in text files.
  await walkReplace(resolvedTarget, values);
  const filesWritten = await countFiles(resolvedTarget);

  return { targetDir: resolvedTarget, filesWritten };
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
