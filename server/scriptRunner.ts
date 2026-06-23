import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import { randomUUID } from 'crypto';
import { EventEmitter } from 'events';
import type { Workspace } from './workspaces';

export type RunStatus = 'running' | 'completed' | 'failed' | 'stopped';

export interface ScriptRun {
  id: string;
  workspaceName: string;
  workspaceRelativePath: string;
  script: string;
  command: string;
  args: string[];
  status: RunStatus;
  startedAt: string;
  endedAt?: string;
  exitCode?: number | null;
  kind?: 'script' | 'deploy';
}

export interface ResolveScriptRunInput {
  targetRepo: string;
  workspaces: Workspace[];
  workspaceRelativePath: string;
  script: string;
  packageManager?: PackageManagerInvocation;
}

export interface ResolvedScriptRun {
  workspace: Workspace;
  command: string;
  args: string[];
}

interface PackageManagerInvocation {
  command: string;
  argsPrefix: string[];
}

export type ScriptRunEvent =
  | { type: 'run:started'; run: ScriptRun }
  | { type: 'run:output'; runId: string; stream: 'stdout' | 'stderr'; text: string }
  | { type: 'run:status'; run: ScriptRun };

export function resolveScriptRun(input: ResolveScriptRunInput): ResolvedScriptRun {
  const workspace = input.workspaces.find(
    (candidate) => candidate.relativePath === input.workspaceRelativePath
  );

  if (!workspace) {
    throw new Error(`Unknown workspace: ${input.workspaceRelativePath}`);
  }

  if (!Object.prototype.hasOwnProperty.call(workspace.scripts, input.script)) {
    throw new Error(`Unknown script "${input.script}" for workspace ${workspace.name}`);
  }

  return {
    workspace,
    command: input.packageManager?.command || 'pnpm',
    args: [...(input.packageManager?.argsPrefix || []), '--dir', workspace.path, 'run', input.script],
  };
}

export class ScriptRunManager extends EventEmitter {
  private readonly runs = new Map<string, ScriptRun>();
  private readonly processes = new Map<string, ChildProcessWithoutNullStreams>();

  start(input: ResolveScriptRunInput): ScriptRun {
    const resolved = resolveScriptRun({
      ...input,
      packageManager: getPackageManagerInvocation(),
    });
    const run: ScriptRun = {
      id: randomUUID(),
      workspaceName: resolved.workspace.name,
      workspaceRelativePath: resolved.workspace.relativePath,
      script: input.script,
      command: resolved.command,
      args: resolved.args,
      status: 'running',
      startedAt: new Date().toISOString(),
      kind: 'script',
    };

    const child = spawn(resolved.command, resolved.args, {
      cwd: input.targetRepo,
      env: process.env,
    });

    this.trackProcess(run, child);

    return run;
  }

  startCommand(input: {
    workspace: Workspace;
    script: string;
    command: string;
    args: string[];
    targetRepo: string;
    kind?: 'script' | 'deploy';
  }): ScriptRun {
    const run: ScriptRun = {
      id: randomUUID(),
      workspaceName: input.workspace.name,
      workspaceRelativePath: input.workspace.relativePath,
      script: input.script,
      command: input.command,
      args: input.args,
      status: 'running',
      startedAt: new Date().toISOString(),
      kind: input.kind || 'script',
    };

    const child = spawn(input.command, input.args, {
      cwd: input.targetRepo,
      env: process.env,
    });

    this.trackProcess(run, child);

    return run;
  }

  stop(runId: string): ScriptRun {
    const run = this.runs.get(runId);
    if (!run) {
      throw new Error(`Unknown run: ${runId}`);
    }

    const child = this.processes.get(runId);
    if (child && run.status === 'running') {
      child.kill('SIGTERM');
      this.finishRun(runId, 'stopped', null);
    }

    return this.runs.get(runId) || run;
  }

  list(): ScriptRun[] {
    return [...this.runs.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  private trackProcess(run: ScriptRun, child: ChildProcessWithoutNullStreams): void {
    this.runs.set(run.id, run);
    this.processes.set(run.id, child);
    this.emitRunEvent({ type: 'run:started', run });

    child.stdout.on('data', (chunk: Buffer) => {
      this.emitRunEvent({
        type: 'run:output',
        runId: run.id,
        stream: 'stdout',
        text: chunk.toString(),
      });
    });

    child.stderr.on('data', (chunk: Buffer) => {
      this.emitRunEvent({
        type: 'run:output',
        runId: run.id,
        stream: 'stderr',
        text: chunk.toString(),
      });
    });

    child.on('error', (error) => {
      this.finishRun(run.id, 'failed', null);
      this.emitRunEvent({
        type: 'run:output',
        runId: run.id,
        stream: 'stderr',
        text: `${error.message}\n`,
      });
    });

    child.on('close', (code) => {
      const current = this.runs.get(run.id);
      if (!current || current.status !== 'running') {
        return;
      }

      this.finishRun(run.id, code === 0 ? 'completed' : 'failed', code);
    });
  }

  private finishRun(runId: string, status: RunStatus, exitCode: number | null): void {
    const run = this.runs.get(runId);
    if (!run) {
      return;
    }

    const updated: ScriptRun = {
      ...run,
      status,
      exitCode,
      endedAt: new Date().toISOString(),
    };

    this.runs.set(runId, updated);
    this.processes.delete(runId);
    this.emitRunEvent({ type: 'run:status', run: updated });
  }

  private emitRunEvent(event: ScriptRunEvent): void {
    this.emit('run-event', event);
  }
}

function getPackageManagerInvocation(): PackageManagerInvocation {
  if (process.env.MONOBOARD_PNPM_PATH) {
    return {
      command: process.env.MONOBOARD_PNPM_PATH,
      argsPrefix: [],
    };
  }

  const npmExecPath = process.env.npm_execpath;

  if (npmExecPath && npmExecPath.includes('pnpm')) {
    return {
      command: process.execPath,
      argsPrefix: [npmExecPath],
    };
  }

  return {
    command: 'pnpm',
    argsPrefix: [],
  };
}
