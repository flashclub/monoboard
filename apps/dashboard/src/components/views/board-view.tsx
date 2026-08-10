import { Metrics } from '@/components/metrics'
import { ProjectCard } from '@/components/project-card'
import { Toolbar } from '@/components/toolbar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  Inspection,
  PackageFilter,
  ScriptRun,
  SortMode,
  ViewMode,
  Workspace,
  WorkspaceScope,
} from '@/types'

export function BoardView({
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
}: {
  deployWorkspace: (workspace: Workspace) => void
  error: string
  filteredWorkspaces: Workspace[]
  filter: PackageFilter
  inspection: Record<string, Inspection>
  isLoading: boolean
  latestRunByWorkspace: Map<string, ScriptRun>
  metrics: { packages: number; scripts: number; running: number; deployable: number }
  navigateToProject: (workspace: Workspace) => void
  query: string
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
}) {
  return (
    <main className="min-h-0">
      <section className="min-w-0 space-y-4">
        <Metrics metrics={metrics} activeFilter={filter} onFilterChange={setFilter} />

        <Tabs onValueChange={(value) => setScope(value as WorkspaceScope)} value={scope}>
          <TabsList>
            <TabsTrigger value="products">全部产品</TabsTrigger>
            <TabsTrigger value="saas">SaaS</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
            <TabsTrigger value="packages">共享包</TabsTrigger>
            <TabsTrigger value="all">所有 workspace</TabsTrigger>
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
            没有匹配当前筛选条件的项目。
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

    </main>
  )
}
