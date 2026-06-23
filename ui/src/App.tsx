import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'

import { Sidebar } from '@/components/sidebar'
import { ProjectDetailPage } from '@/components/project-detail-page'
import { BoardView } from '@/components/views/board-view'
import { DeployView } from '@/components/views/deploy-view'
import { RunsView } from '@/components/views/runs-view'
import { SettingsView } from '@/components/views/settings-view'
import { API_BASE_URL, WS_URL, fetchDashboard } from '@/lib/api'
import { DEPLOY_ACTION, runningKeyFor } from '@/lib/running-key'
import { isApplicationWorkspace, sortWorkspaces } from '@/lib/workspace'
import { parseRoute, projectHref, viewHref } from '@/lib/router'
import type {
  AppRoute,
  AppView,
  CloudflareStatus,
  Inspection,
  LogEntry,
  PackageFilter,
  ScriptRun,
  SortMode,
  ViewMode,
  Workspace,
  WorkspaceScope,
} from '@/types'
import './index.css'

function App() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [runs, setRuns] = useState<ScriptRun[]>([])
  const [logsByRunId, setLogsByRunId] = useState<Record<string, LogEntry[]>>({})
  const [activeRunId, setActiveRunId] = useState('')
  const [runningKey, setRunningKey] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PackageFilter>('all')
  const [scope, setScope] = useState<WorkspaceScope>('apps')
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [sortMode, setSortMode] = useState<SortMode>('activity')
  const [selectedWorkspacePath, setSelectedWorkspacePath] = useState('')
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.pathname))
  const [version, setVersion] = useState('0.0.0')
  const [targetRepo, setTargetRepo] = useState('')
  const [inspection, setInspection] = useState<Record<string, Inspection>>({})
  const [cloudflare, setCloudflare] = useState<CloudflareStatus>({ loggedIn: false, reason: 'timeout' })

  const activeView: AppView = route.name === 'dashboard' ? route.view : 'board'
  const activeRun = useMemo(() => runs.find((run) => run.id === activeRunId) || runs[0], [activeRunId, runs])
  const activeLogs = activeRun ? logsByRunId[activeRun.id] || [] : []

  const runningWorkspacePaths = useMemo(
    () => new Set(runs.filter((run) => run.status === 'running').map((run) => run.workspaceRelativePath)),
    [runs],
  )

  const latestRunByWorkspace = useMemo(() => {
    const latest = new Map<string, ScriptRun>()

    for (const run of runs) {
      const current = latest.get(run.workspaceRelativePath)
      if (!current || run.startedAt > current.startedAt) {
        latest.set(run.workspaceRelativePath, run)
      }
    }

    return latest
  }, [runs])

  const filteredWorkspaces = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return workspaces
      .filter((workspace) => {
        const matchesQuery =
          !normalizedQuery ||
          workspace.name.toLowerCase().includes(normalizedQuery) ||
          workspace.relativePath.toLowerCase().includes(normalizedQuery)
        const isRunning = runningWorkspacePaths.has(workspace.relativePath)

        if (scope === 'apps' && !isApplicationWorkspace(workspace)) return false
        if (scope === 'packages' && isApplicationWorkspace(workspace)) return false
        if (!matchesQuery) return false
        if (filter === 'running') return isRunning
        if (filter === 'deployable') return Boolean(workspace.deploy)
        if (filter === 'idle') return !isRunning
        return true
      })
      .sort((a, b) => sortWorkspaces(a, b, sortMode, runningWorkspacePaths, latestRunByWorkspace))
  }, [filter, latestRunByWorkspace, query, runningWorkspacePaths, scope, sortMode, workspaces])

  const selectedWorkspace = useMemo(
    () =>
      filteredWorkspaces.find((workspace) => workspace.relativePath === selectedWorkspacePath) ||
      filteredWorkspaces[0],
    [filteredWorkspaces, selectedWorkspacePath],
  )
  const routeWorkspace = useMemo(
    () =>
      route.name === 'project'
        ? workspaces.find((workspace) => workspace.relativePath === route.workspaceRelativePath)
        : undefined,
    [route, workspaces],
  )

  const metrics = useMemo(() => {
    const scopedWorkspaces = workspaces.filter((workspace) => {
      if (scope === 'apps') return isApplicationWorkspace(workspace)
      if (scope === 'packages') return !isApplicationWorkspace(workspace)
      return true
    })
    const scopedPaths = new Set(scopedWorkspaces.map((workspace) => workspace.relativePath))
    const totalScripts = scopedWorkspaces.reduce(
      (count, workspace) => count + Object.keys(workspace.scripts).length,
      0,
    )
    const runningCount = runs.filter(
      (run) => run.status === 'running' && scopedPaths.has(run.workspaceRelativePath),
    ).length
    const deployableCount = scopedWorkspaces.filter((workspace) => workspace.deploy).length
    const failedCount = runs.filter(
      (run) => run.status === 'failed' && scopedPaths.has(run.workspaceRelativePath),
    ).length

    return {
      packages: scopedWorkspaces.length,
      scripts: totalScripts,
      running: runningCount,
      deployable: deployableCount,
      failed: failedCount,
    }
  }, [runs, scope, workspaces])

  const sidebarMetrics = useMemo(() => {
    const appWorkspaces = workspaces.filter(isApplicationWorkspace)
    const packageWorkspaces = workspaces.filter((workspace) => !isApplicationWorkspace(workspace))
    const totalScripts = workspaces.reduce(
      (count, workspace) => count + Object.keys(workspace.scripts).length,
      0,
    )

    return {
      apps: appWorkspaces.length,
      deployable: appWorkspaces.filter((workspace) => workspace.deploy).length,
      packages: packageWorkspaces.length,
      scripts: totalScripts,
      workspaces: workspaces.length,
    }
  }, [workspaces])

  const loadDashboard = useCallback(() => {
    setIsLoading(true)
    setError('')

    fetchDashboard()
      .then((data) => {
        setWorkspaces(data.workspaces)
        setRuns(data.runs)
        setInspection(data.inspection)
        setCloudflare(data.cloudflare)
        setVersion(data.version)
        setTargetRepo(data.targetRepo)
        setActiveRunId((current) => current || data.runs[0]?.id || '')
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    let isCancelled = false

    fetchDashboard()
      .then((data) => {
        if (isCancelled) return
        setWorkspaces(data.workspaces)
        setRuns(data.runs)
        setInspection(data.inspection)
        setCloudflare(data.cloudflare)
        setVersion(data.version)
        setTargetRepo(data.targetRepo)
        setActiveRunId((current) => current || data.runs[0]?.id || '')
      })
      .catch((err: Error) => {
        if (!isCancelled) setError(err.message)
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    const handlePopState = () => setRoute(parseRoute(window.location.pathname))

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    let shouldReportSocketError = true
    const socket = new WebSocket(WS_URL)

    socket.onopen = () => {
      setError((current) => (current === 'WebSocket connection failed' ? '' : current))
    }

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data)

      if (message.type === 'runs:snapshot') {
        setRuns(message.runs || [])
        return
      }

      if (message.type === 'run:started') {
        const run = message.run as ScriptRun
        setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)])
        setActiveRunId(run.id)
        setLogsByRunId((current) => ({
          ...current,
          [run.id]: [{ stream: 'system', text: `$ ${run.command} ${run.args.join(' ')}\n` }],
        }))
        return
      }

      if (message.type === 'run:output') {
        setLogsByRunId((current) => ({
          ...current,
          [message.runId]: [...(current[message.runId] || []), { stream: message.stream, text: message.text }],
        }))
        return
      }

      if (message.type === 'run:status') {
        const run = message.run as ScriptRun
        setRuns((current) => current.map((item) => (item.id === run.id ? run : item)))
      }
    }

    socket.onerror = () => {
      if (shouldReportSocketError) setError('WebSocket connection failed')
    }

    return () => {
      shouldReportSocketError = false
      socket.close()
    }
  }, [])

  const runScript = (workspace: Workspace, script: string) => {
    setRunningKey(runningKeyFor(workspace, script))
    setError('')

    fetch(`${API_BASE_URL}/api/scripts/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceRelativePath: workspace.relativePath, script }),
    })
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Unable to run script')
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setRunningKey(''))
  }

  const deployWorkspace = (workspace: Workspace) => {
    setRunningKey(runningKeyFor(workspace, DEPLOY_ACTION))
    setError('')

    fetch(`${API_BASE_URL}/api/deployments/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceRelativePath: workspace.relativePath }),
    })
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Unable to deploy')
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setRunningKey(''))
  }

  const stopRun = (runId: string) => {
    fetch(`${API_BASE_URL}/api/runs/${runId}/stop`, { method: 'POST' })
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Unable to stop run')
      })
      .catch((err: Error) => setError(err.message))
  }

  const navigateToView = (nextView: AppView) => {
    window.history.pushState({}, '', viewHref(nextView))
    setRoute({ name: 'dashboard', view: nextView })
  }

  const navigateToProject = (workspace: Workspace) => {
    setSelectedWorkspacePath(workspace.relativePath)
    window.history.pushState({}, '', projectHref(workspace))
    setRoute({ name: 'project', workspaceRelativePath: workspace.relativePath })
  }

  const viewTitle = {
    board: { title: 'MonoBoard', subtitle: 'Monorepo 本地运行、脚本与部署看板' },
    runs: { title: '运行中心', subtitle: '所有 package 的脚本与部署运行记录' },
    deploy: { title: '部署管理', subtitle: 'Cloudflare Workers 一键部署' },
    settings: { title: '设置', subtitle: '检查项说明与环境信息' },
  }[activeView]

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <div className="mx-auto grid min-h-screen max-w-[1680px] gap-5 px-5 py-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Sidebar
          activeView={activeView}
          navigateToView={navigateToView}
          route={route}
          sidebarMetrics={sidebarMetrics}
          version={version}
        />

        <div className="grid min-h-screen grid-rows-[auto_1fr] gap-5">
          <header className="flex flex-col gap-4 border-b border-zinc-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    {route.name === 'project' ? routeWorkspace?.name || '项目详情' : viewTitle.title}
                  </h1>
                  <p className="mt-0.5 text-sm text-zinc-500">
                    {route.name === 'project' ? '项目脚本、部署与运行详情' : viewTitle.subtitle}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {route.name === 'project' ? (
                <button
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-100"
                  onClick={() => navigateToView(activeView)}
                  type="button"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  返回看板
                </button>
              ) : null}
              <button
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-100 active:scale-[0.98]"
                onClick={loadDashboard}
                type="button"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                刷新
              </button>
            </div>
          </header>

          {route.name === 'project' ? (
            <ProjectDetailPage
              activeLogs={activeLogs}
              activeRun={activeRun}
              deployWorkspace={deployWorkspace}
              inspection={routeWorkspace ? inspection[routeWorkspace.relativePath] : undefined}
              latestRun={routeWorkspace ? latestRunByWorkspace.get(routeWorkspace.relativePath) : undefined}
              navigateToDashboard={() => navigateToView(activeView)}
              running={routeWorkspace ? runningWorkspacePaths.has(routeWorkspace.relativePath) : false}
              runningKey={runningKey}
              runs={runs}
              setActiveRunId={setActiveRunId}
              stopRun={stopRun}
              workspace={routeWorkspace}
            />
          ) : activeView === 'board' ? (
            <BoardView
              activeLogs={activeLogs}
              activeRun={activeRun}
              deployWorkspace={deployWorkspace}
              error={error}
              filteredWorkspaces={filteredWorkspaces}
              filter={filter}
              inspection={inspection}
              isLoading={isLoading}
              latestRunByWorkspace={latestRunByWorkspace}
              metrics={metrics}
              navigateToProject={navigateToProject}
              query={query}
              runs={runs}
              runningKey={runningKey}
              runningWorkspacePaths={runningWorkspacePaths}
              runScript={runScript}
              selectedWorkspace={selectedWorkspace}
              setActiveRunId={setActiveRunId}
              setFilter={setFilter}
              setQuery={setQuery}
              setScope={setScope}
              setSortMode={setSortMode}
              setViewMode={setViewMode}
              scope={scope}
              sortMode={sortMode}
              stopRun={stopRun}
              viewMode={viewMode}
            />
          ) : activeView === 'runs' ? (
            <RunsView
              activeLogs={activeLogs}
              activeRunId={activeRunId}
              error={error}
              isLoading={isLoading}
              runs={runs}
              setActiveRunId={setActiveRunId}
              stopRun={stopRun}
            />
          ) : activeView === 'deploy' ? (
            <DeployView
              deployWorkspace={deployWorkspace}
              error={error}
              inspection={inspection}
              isLoading={isLoading}
              latestRunByWorkspace={latestRunByWorkspace}
              navigateToProject={navigateToProject}
              runningKey={runningKey}
              workspaces={workspaces}
            />
          ) : (
            <SettingsView cloudflare={cloudflare} targetRepo={targetRepo} version={version} />
          )}
        </div>
      </div>
    </div>
  )
}

export default App
