import type { DashboardData } from '@/types'

// In production the UI is served from the same origin as the API, so we use
// empty base (relative URLs). In dev (vite dev server on another port) set
// VITE_API_BASE_URL to point at the backend.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

// Derive the WebSocket URL from the same source as API_BASE_URL. In production
// this is the current page's host; in dev it's the configured backend origin.
export const WS_URL =
  import.meta.env.VITE_API_BASE_URL != null
    ? API_BASE_URL.replace(/^http/, 'ws')
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`

export async function fetchDashboard(): Promise<DashboardData> {
  const [workspaceData, runData, versionData, cloudflareData] = await Promise.all([
    fetch(`${API_BASE_URL}/api/workspaces`).then((res) => {
      if (!res.ok) throw new Error('Failed to load workspaces')
      return res.json()
    }),
    fetch(`${API_BASE_URL}/api/runs`).then((res) => {
      if (!res.ok) throw new Error('Failed to load runs')
      return res.json()
    }),
    fetch(`${API_BASE_URL}/api/version`).then((res) => {
      if (!res.ok) throw new Error('Failed to load version')
      return res.json()
    }),
    fetch(`${API_BASE_URL}/api/cloudflare/status`).then((res) => {
      if (!res.ok) throw new Error('Failed to load cloudflare status')
      return res.json()
    }),
  ])

  return {
    workspaces: workspaceData.workspaces || [],
    targetRepo: workspaceData.targetRepo || '',
    runs: runData.runs || [],
    inspection: workspaceData.inspection || {},
    cloudflare: cloudflareData,
    version: versionData.version || '0.0.0',
  }
}



