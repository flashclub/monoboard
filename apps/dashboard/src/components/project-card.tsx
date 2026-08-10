import { AlertTriangle, Loader2, Play, Rocket, Square } from 'lucide-react'

import { ProgressBar } from '@/components/primitives/progress-bar'
import { StatusChip } from '@/components/primitives/status-chip'
import { cn } from '@/lib/utils'
import { categoryLabel, resolveWorkspaceHealth, stackLabel } from '@/lib/workspace'
import { DEPLOY_ACTION, runningKeyFor } from '@/lib/running-key'
import { STAGE_LABELS, type Inspection, type ScriptRun, type ViewMode, type Workspace } from '@/types'

export function ProjectCard({
  deployWorkspace,
  inspection,
  latestRun,
  onSelect,
  running,
  runningKey,
  runScript,
  selected,
  stopRun,
  viewMode,
  workspace,
}: {
  deployWorkspace: (workspace: Workspace) => void
  inspection?: Inspection
  latestRun?: ScriptRun
  onSelect: () => void
  running: boolean
  runningKey: string
  runScript: (workspace: Workspace, script: string) => void
  selected: boolean
  stopRun: (runId: string) => void
  viewMode: ViewMode
  workspace: Workspace
}) {
  const scripts = Object.keys(workspace.scripts)
  const runningRun = latestRun?.status === 'running' ? latestRun : undefined
  const health = resolveWorkspaceHealth(workspace, running)
  const progress = inspection?.progress ?? 0
  const blockers = inspection?.blockers ?? []
  const category = inspection?.category
  const stack = inspection?.stack
  const capabilities = workspace.capabilities || []

  // Single "启动" button: prefer dev, then start.
  const startScript = scripts.includes('dev') ? 'dev' : scripts.includes('start') ? 'start' : undefined
  const startStarting = startScript ? runningKey === runningKeyFor(workspace, startScript) : false
  const deployStarting = runningKey === runningKeyFor(workspace, DEPLOY_ACTION)

  return (
    <article
      className={cn(
        'group cursor-pointer rounded-lg border bg-white shadow-sm transition hover:border-zinc-300 hover:shadow-md',
        selected ? 'border-zinc-500 ring-2 ring-zinc-200' : running ? 'border-emerald-300' : 'border-zinc-200',
        viewMode === 'list' ? 'flex flex-col gap-3 p-3 md:flex-row md:items-center md:gap-4' : 'flex min-h-[200px] flex-col gap-4 p-4',
      )}
      onClick={onSelect}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-zinc-950">{workspace.name}</h3>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
              {workspace.description || workspace.relativePath}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <StatusChip tone={health.tone}>{health.label}</StatusChip>
          </div>
        </div>

        {/* Category + stack + workers tags */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {category ? <StatusChip tone="info">{categoryLabel(category)}</StatusChip> : null}
          {workspace.stage ? <StatusChip tone={workspace.stage === 'live' ? 'success' : 'neutral'}>{STAGE_LABELS[workspace.stage]}</StatusChip> : null}
          {stack ? <StatusChip tone="neutral">{stackLabel(stack)}</StatusChip> : null}
          {workspace.deploy ? <StatusChip tone="info">Workers</StatusChip> : null}
        </div>

        {capabilities.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {capabilities.slice(0, 2).map((capability) => (
              <span className="rounded-md bg-violet-50 px-2 py-1 text-[11px] font-medium text-violet-700" key={capability.id}>
                {capability.label}
              </span>
            ))}
            {capabilities.length > 2 ? (
              <span className="px-1 py-1 text-[11px] text-zinc-400">+{capabilities.length - 2}</span>
            ) : null}
          </div>
        ) : null}

        {/* Release progress (auto-detected) */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-zinc-500">发布进度</span>
            <span className="tabular-nums text-zinc-500">{progress}%</span>
          </div>
          <ProgressBar value={progress} tone={blockers.length > 0 ? 'warning' : 'primary'} />
        </div>

        {/* Blockers (auto-inferred) */}
        {blockers.length > 0 ? (
          <ul className="mt-3 space-y-1">
            {blockers.slice(0, 3).map((blocker) => (
              <li
                key={blocker.key}
                className={cn(
                  'flex items-center gap-1.5 text-xs',
                  blocker.severity === 'high' ? 'text-red-600' : blocker.severity === 'medium' ? 'text-amber-700' : 'text-zinc-500',
                )}
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{blocker.label}</span>
              </li>
            ))}
            {blockers.length > 3 ? (
              <li className="text-xs text-zinc-400">还有 {blockers.length - 3} 项…</li>
            ) : null}
          </ul>
        ) : null}
      </div>

      {/* Only 启动 + 部署 buttons */}
      <div
        className={cn('flex flex-wrap gap-1.5', viewMode === 'list' ? 'justify-start md:justify-end' : 'mt-auto')}
        onClick={(event) => event.stopPropagation()}
      >
        {runningRun ? (
          <button
            className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
            onClick={() => stopRun(runningRun.id)}
            type="button"
          >
            <Square className="h-3.5 w-3.5" />
            停止
          </button>
        ) : null}

        {startScript ? (
          <button
            className="inline-flex h-8 items-center gap-1 rounded-md bg-zinc-900 px-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={startStarting}
            onClick={() => runScript(workspace, startScript)}
            type="button"
          >
            {startStarting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            启动
          </button>
        ) : null}

        {workspace.deploy ? (
          <button
            className="inline-flex h-8 items-center gap-1 rounded-md bg-sky-600 px-2.5 text-xs font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={deployStarting}
            onClick={() => deployWorkspace(workspace)}
            type="button"
          >
            {deployStarting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            部署
          </button>
        ) : null}
      </div>
    </article>
  )
}
