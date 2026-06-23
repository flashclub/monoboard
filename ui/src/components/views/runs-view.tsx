import { useMemo } from 'react'
import { Loader2, Play, TerminalSquare } from 'lucide-react'

import { EmptyState } from '@/components/primitives/empty-state'
import { StatusChip } from '@/components/primitives/status-chip'
import { ScrollArea } from '@/components/ui/scroll-area'
import { runStatusLabel, runStatusTone } from '@/lib/run-status'
import { cn } from '@/lib/utils'
import type { LogEntry, ScriptRun } from '@/types'

export function RunsView({
  activeLogs,
  activeRunId,
  error,
  isLoading,
  runs,
  setActiveRunId,
  stopRun,
}: {
  activeLogs: LogEntry[]
  activeRunId: string
  error: string
  isLoading: boolean
  runs: ScriptRun[]
  setActiveRunId: (runId: string) => void
  stopRun: (runId: string) => void
}) {
  const activeRun = useMemo(
    () => runs.find((run) => run.id === activeRunId) || runs[0],
    [activeRunId, runs],
  )

  return (
    <main className="grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="flex min-h-0 flex-col rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-200 p-4">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <TerminalSquare className="h-4 w-4" />
            运行记录
          </h2>
          <span className="text-sm text-zinc-500">{runs.length}</span>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="p-2">
            {error ? (
              <div className="m-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            {runs.length === 0 ? (
              <EmptyState isLoading={isLoading} hint="在这里查看所有 package 的脚本运行与部署记录。" />
            ) : (
              <ul className="space-y-1">
                {runs.map((run) => (
                  <li key={run.id}>
                    <button
                      className={cn(
                        'w-full rounded-md border px-3 py-2 text-left transition',
                        activeRun?.id === run.id
                          ? 'border-zinc-400 bg-zinc-100'
                          : 'border-transparent hover:bg-zinc-50',
                      )}
                      onClick={() => setActiveRunId(run.id)}
                      type="button"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {run.kind === 'deploy' ? '部署' : run.script} · {run.workspaceName}
                          </p>
                          <p className="mt-1 truncate font-mono text-xs text-zinc-500">
                            {new Date(run.startedAt).toLocaleString()}
                          </p>
                        </div>
                        <StatusChip tone={runStatusTone(run.status)}>{runStatusLabel(run.status)}</StatusChip>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </ScrollArea>
      </section>

      <section className="flex min-h-0 flex-col rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 p-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-900">终端输出</h2>
            {activeRun ? (
              <p className="mt-1 truncate text-xs text-zinc-500">
                {activeRun.workspaceName} · {activeRun.script}
              </p>
            ) : null}
          </div>
          {activeRun?.status === 'running' ? (
            <button
              className="inline-flex h-8 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:border-red-300 hover:text-red-700"
              onClick={() => stopRun(activeRun.id)}
              type="button"
            >
              <Loader2 className="h-3.5 w-3.5" />
              停止
            </button>
          ) : null}
        </div>

        <TerminalOutput activeLogs={activeLogs} activeRun={activeRun} hasRuns={runs.length > 0} />
      </section>
    </main>
  )
}

// 终端输出面板：当没有选中运行时显示空状态。
export function TerminalOutput({
  activeLogs,
  activeRun,
  hasRuns,
}: {
  activeLogs: LogEntry[]
  activeRun?: ScriptRun
  hasRuns: boolean
}) {
  if (!activeRun) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-zinc-400">
        {hasRuns ? (
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5" />
            选择一条运行记录查看输出
          </span>
        ) : (
          <span>暂无运行记录。</span>
        )}
      </div>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <pre className="min-h-full bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
        {activeLogs.length > 0 ? (
          activeLogs.map((entry, index) => (
            <span
              className={
                entry.stream === 'stderr'
                  ? 'text-red-300'
                  : entry.stream === 'system'
                    ? 'text-sky-300'
                    : 'text-zinc-100'
              }
              key={`${activeRun.id}-${index}`}
            >
              {entry.text}
            </span>
          ))
        ) : (
          <span className="text-zinc-500">等待输出...</span>
        )}
      </pre>
    </ScrollArea>
  )
}
