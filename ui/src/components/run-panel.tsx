import { Square, TerminalSquare } from 'lucide-react'

import { StatusChip } from '@/components/primitives/status-chip'
import { runStatusLabel, runStatusTone } from '@/lib/run-status'
import type { LogEntry, ScriptRun } from '@/types'

export function RunPanel({
  activeLogs,
  activeRun,
  runs,
  setActiveRunId,
  stopRun,
}: {
  activeLogs: LogEntry[]
  activeRun?: ScriptRun
  runs: ScriptRun[]
  setActiveRunId: (runId: string) => void
  stopRun: (runId: string) => void
}) {
  return (
    <aside className="grid min-h-[620px] min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-4">
      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <TerminalSquare className="h-4 w-4" />
            运行记录
          </h2>
          <span className="text-sm text-zinc-500">{runs.length}</span>
        </div>

        <div className="max-h-60 space-y-2 overflow-auto pr-1">
          {runs.length === 0 ? <div className="text-sm text-zinc-500">还没有运行记录。</div> : null}
          {runs.map((run) => (
            <button
              className={`w-full rounded-md border px-3 py-2 text-left transition ${
                activeRun?.id === run.id ? 'border-zinc-400 bg-zinc-100' : 'border-zinc-200 bg-white hover:bg-zinc-50'
              }`}
              key={run.id}
              onClick={() => setActiveRunId(run.id)}
              type="button"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {run.kind === 'deploy' ? '部署' : '运行'} · {run.workspaceName}
                  </p>
                  <p className="mt-1 truncate font-mono text-xs text-zinc-500">{run.script}</p>
                </div>
                <StatusChip tone={runStatusTone(run.status)}>{runStatusLabel(run.status)}</StatusChip>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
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
              <Square className="h-3.5 w-3.5" />
              停止
            </button>
          ) : null}
        </div>

        <pre className="min-h-0 overflow-auto rounded-md bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
          {activeRun ? (
            activeLogs.length > 0 ? (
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
            )
          ) : (
            <span className="text-zinc-500">暂无选中的运行。</span>
          )}
        </pre>
      </section>
    </aside>
  )
}
