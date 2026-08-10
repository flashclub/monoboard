import { ArrowLeft, CheckCircle2, Loader2, Play, Rocket, Square, XCircle } from 'lucide-react'

import { InspectorMetric } from '@/components/primitives/inspector-metric'
import { ProgressBar } from '@/components/primitives/progress-bar'
import { StatusChip } from '@/components/primitives/status-chip'
import { DEPLOY_ACTION, runningKeyFor } from '@/lib/running-key'
import { categoryLabel, resolveWorkspaceHealth, stackLabel } from '@/lib/workspace'
import { cn } from '@/lib/utils'
import { STAGE_LABELS, type Inspection, type ScriptRun, type Workspace } from '@/types'

export function ProjectDetailPage({
  deployWorkspace,
  inspection,
  latestRun,
  navigateToDashboard,
  running,
  runningKey,
  runScript,
  stopRun,
  workspace,
}: {
  deployWorkspace: (workspace: Workspace) => void
  inspection?: Inspection
  latestRun?: ScriptRun
  navigateToDashboard: () => void
  running: boolean
  runningKey: string
  runScript: (workspace: Workspace, script: string) => void
  stopRun: (runId: string) => void
  workspace?: Workspace
}) {
  if (!workspace) {
    return (
      <main className="rounded-lg border border-zinc-200 bg-white p-8 text-sm text-zinc-500 shadow-sm">
        未找到这个项目。它可能已从 workspace 中移除。
        <div className="mt-4">
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
            onClick={() => navigateToDashboard()}
            type="button"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回看板
          </button>
        </div>
      </main>
    )
  }

  const health = resolveWorkspaceHealth(workspace, running)
  const category = inspection?.category
  const stack = inspection?.stack
  const progress = inspection?.progress ?? 0
  const launch = inspection?.launchReadiness
  const checks = inspection?.checks ?? {}
  const blockers = inspection?.blockers ?? []
  const deployStarting = runningKey === runningKeyFor(workspace, DEPLOY_ACTION)
  const scriptNames = Object.keys(workspace.scripts)
  const startScript = scriptNames.includes('dev') ? 'dev' : scriptNames.includes('start') ? 'start' : undefined
  const startStarting = startScript ? runningKey === runningKeyFor(workspace, startScript) : false

  // Only show check entries that are part of this category's set.
  const checkEntries = Object.entries(checks)

  return (
    <main className="min-w-0 space-y-4">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-bold text-zinc-950">{workspace.name}</h2>
              <StatusChip tone={health.tone}>{health.label}</StatusChip>
              {category ? <StatusChip tone="info">{categoryLabel(category)}</StatusChip> : null}
              {workspace.stage ? <StatusChip tone={workspace.stage === 'live' ? 'success' : 'neutral'}>{STAGE_LABELS[workspace.stage]}</StatusChip> : null}
              {stack ? <StatusChip tone="neutral">{stackLabel(stack)}</StatusChip> : null}
              {workspace.deploy ? <StatusChip tone="info">Workers</StatusChip> : null}
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
              {workspace.description || workspace.relativePath}
            </p>
            {workspace.capabilities?.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {workspace.capabilities.map((capability) => (
                  <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700" key={capability.id}>
                    {capability.label}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {startScript && !running ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-zinc-950 px-3 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                disabled={startStarting}
                onClick={() => runScript(workspace, startScript)}
                type="button"
              >
                {startStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                启动开发
              </button>
            ) : null}
            {workspace.deploy ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-sky-600 px-3 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-60"
                disabled={deployStarting}
                onClick={() => deployWorkspace(workspace)}
                type="button"
              >
                {deployStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                一键部署
              </button>
            ) : null}
            {latestRun?.status === 'running' ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50"
                onClick={() => stopRun(latestRun.id)}
                type="button"
              >
                <Square className="h-4 w-4" />
                停止
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
          <InspectorMetric label="版本" value={workspace.version || '0.0.0'} />
          <InspectorMetric label="部署" value={workspace.deploy ? workspace.deploy.projectName : '未配置'} />
          <InspectorMetric label="脚本" value={`${Object.keys(workspace.scripts).length} 个`} />
        </div>
      </section>

      <div>
        <section className="space-y-4">
          <NextActionsSection blockers={blockers} workspace={workspace} />

          <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">上线准备</h3>
                <p className="mt-1 text-xs text-zinc-500">自动检查文档、构建、测试、配置和部署入口。</p>
              </div>
              <span className="tabular-nums text-sm text-zinc-500">{progress}%</span>
            </div>
            <div className="mt-3">
              <ProgressBar value={progress} />
            </div>

            {launch ? (
              <div className="mt-4 rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-700">关键项</span>
                  <span className="tabular-nums text-zinc-500">
                    {launch.done}/{launch.total} · {launch.percent}%
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar value={launch.percent} tone={launch.percent < 100 ? 'warning' : 'primary'} />
                </div>
              </div>
            ) : null}
          </section>

          <IterationSection blockers={blockers} category={category} launchPercent={launch?.percent ?? 0} stack={stack} />

          <details className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <summary className="cursor-pointer text-sm font-semibold text-zinc-900">技术检查详情</summary>
            <ul className="mt-4 grid gap-1 md:grid-cols-2">
              {checkEntries.length === 0 ? (
                <li className="text-sm text-zinc-500">暂无自动检测结果。</li>
              ) : (
                checkEntries.map(([key, passed]) => {
                  const blocker = blockers.find((b) => b.key === key)
                  return (
                    <li className="flex items-center gap-2 px-1 py-1 text-sm" key={key}>
                      {passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className={cn('h-4 w-4 shrink-0', blocker?.severity === 'high' ? 'text-red-500' : 'text-amber-500')} />
                      )}
                      <span className={cn('truncate', passed ? 'text-zinc-700' : blocker?.severity === 'high' ? 'text-red-700' : 'text-amber-700')}>
                        {blocker?.label || key}
                      </span>
                    </li>
                  )
                })
              )}
            </ul>
          </details>
        </section>

      </div>
    </main>
  )
}


function NextActionsSection({
  blockers,
  workspace,
}: {
  blockers: Inspection['blockers']
  workspace: Workspace
}) {
  const topBlockers = [...blockers].sort((a, b) => severityRank(a.severity) - severityRank(b.severity)).slice(0, 3)

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">下一步建议</h3>
          <p className="mt-1 text-xs text-zinc-500">优先处理这些事项，就能更接近可管理、可发布状态。</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {topBlockers.length === 0 ? (
          <div className="rounded-md border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            当前没有明显阻塞项。可以继续规划需求、验证体验，或准备下一次发布。
          </div>
        ) : (
          topBlockers.map((blocker) => (
            <div
              className={cn(
                'rounded-md border px-3 py-2',
                blocker.severity === 'high'
                  ? 'border-red-100 bg-red-50'
                  : blocker.severity === 'medium'
                    ? 'border-amber-100 bg-amber-50'
                    : 'border-zinc-100 bg-zinc-50',
              )}
              key={blocker.key}
            >
              <div className="flex items-center justify-between gap-3">
                <p
                  className={cn(
                    'text-sm font-medium',
                    blocker.severity === 'high'
                      ? 'text-red-800'
                      : blocker.severity === 'medium'
                        ? 'text-amber-800'
                        : 'text-zinc-800',
                  )}
                >
                  {blocker.label}
                </p>
                <span className="shrink-0 text-xs text-zinc-500">{blocker.severity}</span>
              </div>
              <p
                className={cn(
                  'mt-1 text-xs',
                  blocker.severity === 'high'
                    ? 'text-red-700'
                    : blocker.severity === 'medium'
                      ? 'text-amber-700'
                      : 'text-zinc-600',
                )}
              >
                {blocker.action}
              </p>
            </div>
          ))
        )}
      </div>

      {!workspace.deploy ? (
        <p className="mt-3 text-xs text-zinc-500">部署入口尚未配置；后续可在项目配置里补充 Cloudflare Worker 名称和目标账号。</p>
      ) : null}
    </section>
  )
}

function IterationSection({
  blockers,
  category,
  launchPercent,
  stack,
}: {
  blockers: Inspection['blockers']
  category?: string
  launchPercent: number
  stack?: string
}) {
  const highBlockers = blockers.filter((blocker) => blocker.severity === 'high').length
  const stage = launchPercent >= 100 ? '可发布' : highBlockers > 0 ? '补基础' : '打磨中'
  const focus = highBlockers > 0 ? '先处理高优先级阻塞项' : launchPercent < 100 ? '补齐上线关键项' : '规划下一轮产品改进'

  const items = [
    `阶段：${stage}`,
    `当前重点：${focus}`,
    `项目类型：${category ? categoryLabel(category) : '未识别'}`,
    `技术栈：${stack ? stackLabel(stack) : '未识别'}`,
  ]

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">产品迭代</h3>
          <p className="mt-1 text-xs text-zinc-500">面向管理者的简要判断，后续可以接需求、版本计划和负责人。</p>
        </div>
        <StatusChip tone={stage === '可发布' ? 'success' : highBlockers > 0 ? 'warning' : 'info'}>{stage}</StatusChip>
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {items.map((item) => (
          <div className="rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm text-zinc-700" key={item}>
            {item}
          </div>
        ))}
      </div>
    </section>
  )
}

function severityRank(severity: 'high' | 'medium' | 'low'): number {
  if (severity === 'high') return 0
  if (severity === 'medium') return 1
  return 2
}
