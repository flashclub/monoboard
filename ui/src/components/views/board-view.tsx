import { Metrics } from '@/components/metrics'
import { ProjectCard } from '@/components/project-card'
import { RunPanel } from '@/components/run-panel'
import { Toolbar } from '@/components/toolbar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  Inspection,
  LogEntry,
  PackageFilter,
  ScriptRun,
  SortMode,
  ViewMode,
  Workspace,
  WorkspaceScope,
} from '@/types'

export function BoardView({
  activeLogs,
  activeRun,
  deployWorkspace,
  error,
  filteredWorkspaces,
  filter,
  inspection,
  isLoading,
  latestRunByWorkspace,
  metrics,
  navigateToProject,
  query,
  runs,
  runningKey,
  runningWorkspacePaths,
  runScript,
  selectedWorkspace,
  setFilter,
  setQuery,
  setScope,
  setSortMode,
  setViewMode,
  scope,
  sortMode,
  stopRun,
  viewMode,
  setActiveRunId,
}: {
  activeLogs: LogEntry[]
  activeRun?: ScriptRun
  deployWorkspace: (workspace: Workspace) => void
  error: string
  filteredWorkspaces: Workspace[]
  filter: PackageFilter
  inspection: Record<string, Inspection>
  isLoading: boolean
  latestRunByWorkspace: Map<string, ScriptRun>
  metrics: { packages: number; scripts: number; running: number; deployable: number; failed: number }
  navigateToProject: (workspace: Workspace) => void
  query: string
  runs: ScriptRun[]
  runningKey: string
  runningWorkspacePaths: Set<string>
  runScript: (workspace: Workspace, script: string) => void
  selectedWorkspace?: Workspace
  setFilter: (filter: PackageFilter) => void
  setQuery: (query: string) => void
  setScope: (scope: WorkspaceScope) => void
  setSortMode: (sortMode: SortMode) => void
  setViewMode: (viewMode: ViewMode) => void
  scope: WorkspaceScope
  sortMode: SortMode
  stopRun: (runId: string) => void
  viewMode: ViewMode
  setActiveRunId: (runId: string) => void
}) {
  return (
    <main className="grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="min-w-0 space-y-4">
        <Metrics metrics={metrics} activeFilter={filter} onFilterChange={setFilter} />

        <Tabs onValueChange={(value) => setScope(value as WorkspaceScope)} value={scope}>
          <TabsList>
            <TabsTrigger value="apps">仅应用</TabsTrigger>
            <TabsTrigger value="all">全部 workspace</TabsTrigger>
            <TabsTrigger value="packages">库/配置</TabsTrigger>
          </TabsList>
        </Tabs>

        <Toolbar
          filter={filter}
          query={query}
          resultCount={filteredWorkspaces.length}
          setFilter={setFilter}
          setQuery={setQuery}
          setSortMode={setSortMode}
          setViewMode={setViewMode}
          sortMode={sortMode}
          viewMode={viewMode}
        />

        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        {filteredWorkspaces.length === 0 && !isLoading ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
            没有匹配当前筛选条件的 package。
          </div>
        ) : null}

        <div className={viewMode === 'cards' ? 'grid gap-3 lg:grid-cols-2 2xl:grid-cols-3' : 'space-y-2'}>
          {filteredWorkspaces.map((workspace) => (
            <ProjectCard
              deployWorkspace={deployWorkspace}
              inspection={inspection[workspace.relativePath]}
              key={workspace.relativePath}
              latestRun={latestRunByWorkspace.get(workspace.relativePath)}
              onSelect={() => navigateToProject(workspace)}
              runningKey={runningKey}
              runScript={runScript}
              running={runningWorkspacePaths.has(workspace.relativePath)}
              selected={selectedWorkspace?.relativePath === workspace.relativePath}
              stopRun={stopRun}
              viewMode={viewMode}
              workspace={workspace}
            />
          ))}
        </div>
      </section>

      <RunPanel
        activeLogs={activeLogs}
        activeRun={activeRun}
        runs={runs}
        setActiveRunId={setActiveRunId}
        stopRun={stopRun}
      />
    </main>
  )
}
