export interface Workspace {
  name: string
  version?: string
  description?: string
  path: string
  relativePath: string
  scripts: Record<string, string>
  dependencies?: string[]
  deploy?: DeployTarget
  /** Declared in package.json via `monoboard.category`. Overrides auto-inference. */
  category?: string
  /** Declared in package.json via `monoboard.stack`. Overrides auto-inference. */
  stack?: string
  /** Product lifecycle stage shown in the portfolio dashboard. */
  stage?: ProjectStage
  /** Shared abilities this workspace provides to other products. */
  capabilities?: WorkspaceCapability[]
}

export type ProjectStage = 'planning' | 'building' | 'live' | 'paused'

export interface WorkspaceCapability {
  id: string
  label: string
  description?: string
}

export interface DeployTarget {
  provider: 'cloudflare-workers'
  projectName: string
  outputDir: string
  url: string
}

/** Known tech stacks. The authoritative stack comes from the backend inspection. */
export const STACK_LABELS: Record<string, string> = {
  nextjs: 'Next.js',
  nuxt: 'Nuxt',
  astro: 'Astro',
  'vite-spa': 'Vite SPA',
  hono: 'Hono',
  worker: 'Worker',
  static: 'Static',
  unknown: 'Unknown',
}

export type RunStatus = 'running' | 'completed' | 'failed' | 'stopped'
export type ViewMode = 'cards' | 'list'
export type PackageFilter = 'all' | 'running' | 'deployable' | 'idle'
export type WorkspaceScope = 'products' | 'saas' | 'api' | 'all' | 'packages'
export type SortMode = 'activity' | 'scripts' | 'deploy' | 'name'

/** Top-level view shown in the main content area, switched from the sidebar. */
export type AppView = 'board' | 'capabilities' | 'deploy' | 'settings'

export type AppRoute =
  | { name: 'dashboard'; view: AppView }
  | { name: 'project'; workspaceRelativePath: string }

export interface ScriptRun {
  id: string
  workspaceName: string
  workspaceRelativePath: string
  script: string
  command: string
  args: string[]
  status: RunStatus
  startedAt: string
  endedAt?: string
  exitCode?: number | null
  kind?: 'script' | 'deploy'
}

export interface DashboardData {
  workspaces: Workspace[]
  targetRepo: string
  runs: ScriptRun[]
  inspection: Record<string, Inspection>
  cloudflare: CloudflareStatus
  version: string
}

/** Auto-detected inspection result for one workspace. Checks are file/field existence. */
export interface Inspection {
  checks: Record<string, boolean>
  progress: number
  launchReadiness: { done: number; total: number; percent: number }
  blockers: { key: string; label: string; severity: 'high' | 'medium' | 'low'; action: string }[]
  category: string
  stack: string
}

export interface CloudflareStatus {
  loggedIn: boolean
  email?: string
  accounts?: { id: string; name: string }[]
  reason?: string
}

/** Fixed set of project categories. Labels are user-facing. */
export const CATEGORY_LABELS: Record<string, string> = {
  api: 'API',
  saas: 'SaaS',
  library: 'Library',
  cli: 'CLI',
  app: 'App',
}

export const STAGE_LABELS: Record<ProjectStage, string> = {
  planning: '规划中',
  building: '开发中',
  live: '已上线',
  paused: '已暂停',
}

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'
