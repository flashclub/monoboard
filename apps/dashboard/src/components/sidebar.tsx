import { Blocks, Boxes, Home, Rocket, Settings } from 'lucide-react'

import { SidebarButton } from '@/components/primitives/sidebar-button'
import { cn } from '@/lib/utils'
import type { AppRoute, AppView } from '@/types'

export function Sidebar({
  activeView,
  navigateToView,
  route,
  sidebarMetrics,
  version,
}: {
  activeView: AppView
  navigateToView: (view: AppView) => void
  route: AppRoute
  sidebarMetrics: {
    apps: number
    capabilities: number
    deployable: number
    packages: number
    scripts: number
    workspaces: number
  }
  version: string
}) {
  const onDashboard = route.name === 'dashboard'

  return (
    <aside className="min-w-0 lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)]">
      <div className="flex h-full flex-col rounded-lg border border-zinc-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-sm">
            <Boxes className="h-4 w-4 text-zinc-800" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-zinc-950">MonoBoard</p>
            <p className="truncate text-xs text-zinc-500">Product workspace</p>
          </div>
        </div>

        <nav className="mt-4 space-y-1">
          <SidebarButton
            active={onDashboard && activeView === 'board'}
            icon={<Home className="h-4 w-4" />}
            label="项目总览"
            onClick={() => navigateToView('board')}
            value={`${sidebarMetrics.workspaces}`}
          />
          <SidebarButton
            active={onDashboard && activeView === 'capabilities'}
            icon={<Blocks className="h-4 w-4" />}
            label="共享能力"
            onClick={() => navigateToView('capabilities')}
            value={`${sidebarMetrics.capabilities}`}
          />
          <SidebarButton
            active={onDashboard && activeView === 'deploy'}
            icon={<Rocket className="h-4 w-4" />}
            label="部署管理"
            onClick={() => navigateToView('deploy')}
            value={`${sidebarMetrics.deployable}`}
          />
        </nav>

        <div className="mt-auto flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-700">MonoBoard</p>
            <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">v{version}</p>
          </div>
          <button
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition',
              onDashboard && activeView === 'settings'
                ? 'bg-zinc-950 text-white'
                : 'text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-800',
            )}
            onClick={() => navigateToView('settings')}
            title="设置"
            type="button"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}
