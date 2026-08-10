import type { AppRoute, AppView, Workspace } from '@/types'

export const PROJECT_ROUTE_PREFIX = '/projects/'
const VIEW_PATHS: Record<string, AppView> = {
  '/capabilities': 'capabilities',
  '/deploy': 'deploy',
  '/settings': 'settings',
}

export function parseRoute(pathname: string): AppRoute {
  if (pathname.startsWith(PROJECT_ROUTE_PREFIX)) {
    return {
      name: 'project',
      workspaceRelativePath: decodeURIComponent(pathname.slice(PROJECT_ROUTE_PREFIX.length)),
    }
  }

  const view = VIEW_PATHS[pathname]
  return { name: 'dashboard', view: view ?? 'board' }
}

export function viewHref(view: AppView): string {
  return view === 'board' ? '/' : `/${view}`
}

export function projectHref(workspace: Workspace): string {
  return `${PROJECT_ROUTE_PREFIX}${encodeURIComponent(workspace.relativePath)}`
}
