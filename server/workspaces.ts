import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import fg from 'fast-glob';

export interface Workspace {
  name: string;
  version?: string;
  description?: string;
  path: string;
  relativePath: string;
  scripts: Record<string, string>;
  dependencies?: string[];
  deploy?: DeployTarget;
  /** Declared in package.json via `monoboard.category`. Overrides auto-inference. */
  category?: string;
  /** Declared in package.json via `monoboard.stack`. Overrides auto-inference. */
  stack?: string;
  /** Product lifecycle stage shown in the portfolio dashboard. */
  stage?: ProjectStage;
  /** Shared abilities this workspace provides to other products. */
  capabilities?: WorkspaceCapability[];
}

export type ProjectStage = 'planning' | 'building' | 'live' | 'paused';

export interface WorkspaceCapability {
  id: string;
  label: string;
  description?: string;
}

export interface DeployTarget {
  provider: 'cloudflare-workers';
  projectName: string;
  outputDir: string;
  url: string;
}

interface PnpmWorkspaceYaml {
  packages?: string[];
}

export async function getWorkspaces(targetRepo: string): Promise<Workspace[]> {
  const workspaceYamlPath = path.join(targetRepo, 'pnpm-workspace.yaml');
  let fileContents: string;

  try {
    fileContents = await fs.readFile(workspaceYamlPath, 'utf8');
  } catch (error) {
    if (isNodeError(error) && error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }

  const data = yaml.load(fileContents) as PnpmWorkspaceYaml | null;

  if (!data?.packages?.length) {
    return [];
  }

  const packageJsonPatterns = data.packages.map((workspacePattern) =>
    path.posix.join(workspacePattern, 'package.json')
  );

  const entries = await fg(packageJsonPatterns, {
    cwd: targetRepo,
    absolute: true,
    ignore: ['**/node_modules/**'],
  });

  const workspaces = await Promise.all(
    entries.map(async (entry) => {
      const content = await fs.readFile(entry, 'utf8');
      const pkg = JSON.parse(content) as {
        name?: string;
        version?: string;
        description?: string;
        scripts?: Record<string, string>;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        monoboard?: {
          hidden?: boolean;
          deploy?: {
            provider?: 'cloudflare-workers';
            projectName?: string;
            outputDir?: string;
          };
          category?: string;
          stack?: string;
          description?: string;
          stage?: ProjectStage;
          capabilities?: Array<string | WorkspaceCapability>;
        };
      };
      if (pkg.monoboard?.hidden) {
        return null;
      }
      const dirPath = path.dirname(entry);
      const relativePath = path.relative(targetRepo, dirPath);
      const name = pkg.name || path.basename(dirPath);

      return {
        name,
        version: pkg.version,
        description: pkg.monoboard?.description || pkg.description,
        path: dirPath,
        relativePath,
        scripts: pkg.scripts || {},
        dependencies: Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }),
        deploy: resolveDeployTarget(name, relativePath, pkg),
        category: pkg.monoboard?.category,
        stack: pkg.monoboard?.stack,
        stage: pkg.monoboard?.stage,
        capabilities: normalizeCapabilities(pkg.monoboard?.capabilities),
      };
    })
  );

  return workspaces
    .filter((workspace): workspace is NonNullable<typeof workspace> => workspace !== null)
    .sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function normalizeCapabilities(
  capabilities: Array<string | WorkspaceCapability> | undefined,
): WorkspaceCapability[] {
  return (capabilities || []).flatMap((capability) => {
    if (typeof capability === 'string') {
      const id = capability.trim();
      return id ? [{ id, label: id }] : [];
    }

    const id = capability.id?.trim();
    const label = capability.label?.trim();
    return id && label ? [{ id, label, description: capability.description?.trim() || undefined }] : [];
  });
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

function resolveDeployTarget(
  packageName: string,
  relativePath: string,
  pkg: {
    scripts?: Record<string, string>;
    monoboard?: {
      deploy?: {
        provider?: 'cloudflare-workers';
        projectName?: string;
        outputDir?: string;
      };
    };
  }
): DeployTarget | undefined {
  if (!pkg.scripts?.build) {
    return undefined;
  }

  const deployConfig = pkg.monoboard?.deploy;
  const projectName = deployConfig?.projectName || cloudflareWorkersProjectName(packageName, relativePath);
  const outputDir = deployConfig?.outputDir || 'dist';

  return {
    provider: 'cloudflare-workers',
    projectName,
    outputDir,
    url: `https://${projectName}.workers.dev`,
  };
}

function cloudflareWorkersProjectName(packageName: string, relativePath: string): string {
  const source = packageName || relativePath;
  const withoutScope = source.replace(/^@[^/]+\//, '');

  return withoutScope
    .replace(/-site$/, '')
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}
