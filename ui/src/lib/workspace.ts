import { CATEGORY_LABELS, STACK_LABELS, type ScriptRun, type SortMode, type Tone, type Workspace } from '@/types'

export function resolveWorkspaceHealth(
  workspace: Workspace,
  running: boolean,
): { label: string; tone: Tone; warning?: string } {
  const scripts = Object.keys(workspace.scripts)

  if (running) {
    return { label: '运行中', tone: 'success' }
  }

  if (scripts.length === 0) {
    return { label: '配置包', tone: 'neutral', warning: '没有可运行脚本，通常是共享配置包' }
  }

  if (!scripts.includes('dev') && !scripts.includes('start')) {
    return isApplicationWorkspace(workspace)
      ? { label: '无 dev', tone: 'warning', warning: '未找到 dev/start 启动脚本' }
      : { label: '库包', tone: 'neutral', warning: '库/配置包默认不作为应用启动' }
  }

  return { label: '就绪', tone: workspace.deploy ? 'info' : 'neutral' }
}

export function isApplicationWorkspace(workspace: Workspace): boolean {
  const scripts = Object.keys(workspace.scripts)

  return (
    workspace.relativePath.startsWith('apps/') ||
    workspace.relativePath.startsWith('app/') ||
    workspace.relativePath.startsWith('services/') ||
    Boolean(workspace.deploy) ||
    scripts.includes('dev') ||
    scripts.includes('start')
  )
}

/** Frontend fallback category label. The authoritative category comes from the
 * backend inspection, but this keeps a label available without inspection. */
export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] || category
}

/** Label for a tech stack id (e.g. 'nextjs' → 'Next.js'). */
export function stackLabel(stack: string): string {
  return STACK_LABELS[stack] || stack
}

export function sortWorkspaces(
  a: Workspace,
  b: Workspace,
  sortMode: SortMode,
  runningWorkspacePaths: Set<string>,
  latestRunByWorkspace: Map<string, ScriptRun>,
): number {
  if (sortMode === 'name') {
    return a.name.localeCompare(b.name)
  }

  if (sortMode === 'scripts') {
    return Object.keys(b.scripts).length - Object.keys(a.scripts).length || a.name.localeCompare(b.name)
  }

  if (sortMode === 'deploy') {
    return Number(Boolean(b.deploy)) - Number(Boolean(a.deploy)) || a.name.localeCompare(b.name)
  }

  const activityScore = (workspace: Workspace) => {
    const latestRun = latestRunByWorkspace.get(workspace.relativePath)
    const latestTime = latestRun ? new Date(latestRun.startedAt).getTime() / 1_000_000_000_000 : 0

    return (
      Number(runningWorkspacePaths.has(workspace.relativePath)) * 100 +
      Number(Boolean(workspace.deploy)) * 10 +
      latestTime
    )
  }

  return activityScore(b) - activityScore(a) || a.name.localeCompare(b.name)
}
