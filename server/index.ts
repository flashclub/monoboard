import express from 'express';
import { createServer } from 'http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { WebSocketServer } from 'ws';
import { resolveTargetRepo } from './config';
import { getWorkspaces } from './workspaces';
import { ScriptRunManager, type ScriptRunEvent } from './scriptRunner';
import { getPnpmCommand, resolveWorkersDeployRun } from './deploy';
import { inspectWorkspace } from './checklist';
import { resolveStack } from './stack';

const app = express();
const port = Number(process.env.PORT || 1709);
const runManager = new ScriptRunManager();

// MonoBoard's own version, read once from the root package.json at startup.
const pkgRoot = path.resolve(__dirname, '..');
let monoboardVersion = '0.0.0';
try {
  const pkg = JSON.parse(readFileSync(path.join(pkgRoot, 'package.json'), 'utf8')) as {
    version?: string;
  };
  monoboardVersion = pkg.version || monoboardVersion;
} catch {
  // Fall back to the default above if package.json can't be read.
}

// Locate the built dashboard (../apps/dashboard/dist relative to this server file). In dev mode
// (vite dev server) this directory may be absent; we only serve it in prod.
const dashboardDistDir = path.resolve(__dirname, '../apps/dashboard/dist');
const dashboardIndexHtml = path.join(dashboardDistDir, 'index.html');
const hasBuiltDashboard = existsSync(dashboardIndexHtml) && statSync(dashboardIndexHtml).isFile();

app.use(express.json());

const TARGET_REPO = resolveTargetRepo();

app.get('/api/workspaces', async (req, res) => {
  const workspaces = await getWorkspaces(TARGET_REPO);
  // Run automatic inspection for each workspace (file/field existence checks).
  const inspections = await Promise.all(workspaces.map((w) => inspectWorkspace(w)));
  const inspection: Record<string, (typeof inspections)[number]> = {};
  workspaces.forEach((workspace, index) => {
    inspection[workspace.relativePath] = inspections[index];
  });
  res.json({ workspaces, inspection, targetRepo: TARGET_REPO });
});

app.get('/api/runs', (req, res) => {
  res.json({ runs: runManager.list() });
});

app.post('/api/scripts/run', async (req, res) => {
  try {
    const { workspaceRelativePath, script } = req.body as {
      workspaceRelativePath?: string;
      script?: string;
    };

    if (!workspaceRelativePath || !script) {
      res.status(400).json({ error: 'workspaceRelativePath and script are required' });
      return;
    }

    const workspaces = await getWorkspaces(TARGET_REPO);
    const run = runManager.start({
      targetRepo: TARGET_REPO,
      workspaces,
      workspaceRelativePath,
      script,
    });

    res.status(202).json({ run });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to run script' });
  }
});

app.post('/api/deployments/run', async (req, res) => {
  try {
    const { workspaceRelativePath } = req.body as {
      workspaceRelativePath?: string;
    };

    if (!workspaceRelativePath) {
      res.status(400).json({ error: 'workspaceRelativePath is required' });
      return;
    }

    const workspaces = await getWorkspaces(TARGET_REPO);
    const workspace = workspaces.find((candidate) => candidate.relativePath === workspaceRelativePath);

    if (!workspace) {
      res.status(404).json({ error: `Unknown workspace: ${workspaceRelativePath}` });
      return;
    }

    const stack = await resolveStack(workspace);
    const deployRun = resolveWorkersDeployRun({
      workspace,
      targetRepo: TARGET_REPO,
      pnpmCommand: getPnpmCommand(),
      stack,
    });
    const run = runManager.startCommand({
      workspace,
      script: 'deploy:cloudflare-workers',
      command: deployRun.command,
      args: deployRun.args,
      targetRepo: TARGET_REPO,
      kind: 'deploy',
    });

    res.status(202).json({ run, deploy: workspace.deploy });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to deploy' });
  }
});

app.post('/api/runs/:runId/stop', (req, res) => {
  try {
    const run = runManager.stop(req.params.runId);
    res.json({ run });
  } catch (error) {
    res.status(404).json({ error: error instanceof Error ? error.message : 'Unable to stop run' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'MonoBoard API is running' });
});

app.get('/api/version', (req, res) => {
  res.json({ version: monoboardVersion });
});

// Cloudflare connection status — detects whether wrangler is installed and
// authenticated. Result is cached briefly to avoid repeated network calls.
interface CloudflareStatus {
  loggedIn: boolean;
  email?: string;
  accounts?: { id: string; name: string }[];
  reason?: string;
}
let cfCache: { value: CloudflareStatus; at: number } | null = null;
const CF_CACHE_TTL = 30_000;

function detectCloudflareStatus(): Promise<CloudflareStatus> {
  if (cfCache && Date.now() - cfCache.at < CF_CACHE_TTL) {
    return Promise.resolve(cfCache.value);
  }

  return new Promise((resolve) => {
    // Prefer a `wrangler` already on PATH (fast); fall back to `pnpm dlx` to
    // match the deploy command's resolution when wrangler isn't global.
    const pnpm = getPnpmCommand();
    const child = spawn(pnpm, ['exec', 'wrangler', 'whoami', '--json'], {
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));

    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      const value: CloudflareStatus = { loggedIn: false, reason: 'timeout' };
      cfCache = { value, at: Date.now() };
      resolve(value);
    }, 20_000);

    child.on('error', () => {
      clearTimeout(timer);
      const value: CloudflareStatus = { loggedIn: false, reason: 'wrangler-not-found' };
      cfCache = { value, at: Date.now() };
      resolve(value);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        try {
          const parsed = JSON.parse(stdout) as {
            loggedIn?: boolean;
            email?: string;
            accounts?: { id: string; name: string }[];
          };
          const value: CloudflareStatus = {
            loggedIn: parsed.loggedIn === true,
            email: parsed.email,
            accounts: parsed.accounts,
          };
          cfCache = { value, at: Date.now() };
          resolve(value);
        } catch {
          const value: CloudflareStatus = { loggedIn: false, reason: 'parse-error' };
          cfCache = { value, at: Date.now() };
          resolve(value);
        }
      } else {
        const value: CloudflareStatus = {
          loggedIn: false,
          reason: stderr.trim() || `exit-${code}`,
        };
        cfCache = { value, at: Date.now() };
        resolve(value);
      }
    });
  });
}

app.get('/api/cloudflare/status', async (req, res) => {
  const status = await detectCloudflareStatus();
  res.json(status);
});

// Serve the built UI from the same origin (single-port production mode).
// Mounted after /api routes so they always take precedence. Falls through to
// index.html for unknown non-API paths (SPA routing).
if (hasBuiltDashboard) {
  app.use(express.static(dashboardDistDir));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(dashboardIndexHtml);
  });
}

const server = createServer(app);
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  console.log('Client connected to WebSocket');
  ws.send(JSON.stringify({ type: 'info', message: 'Connected to MonoBoard Server' }));
  ws.send(JSON.stringify({ type: 'runs:snapshot', runs: runManager.list() }));
});

runManager.on('run-event', (event: ScriptRunEvent) => {
  const payload = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) {
      client.send(payload);
    }
  }
});

// This dashboard can run arbitrary workspace scripts, so it must not be
// reachable from the local network by default. Set MONOBOARD_HOST explicitly
// only when a trusted reverse proxy/auth layer protects it.
const host = process.env.MONOBOARD_HOST || '127.0.0.1';

server.listen(port, host, () => {
  console.log(`🚀 MonoBoard is running on http://${host}:${port}`);
  console.log(`📂 Target Monorepo: ${TARGET_REPO}`);
  if (hasBuiltDashboard) {
    console.log(`🖥️  Dashboard served from build (single port)`);
  } else {
    console.log(`🖥️  Dashboard build not found — run \`pnpm build:dashboard\`, or use dev mode (pnpm dev:dashboard)`);
  }
});
