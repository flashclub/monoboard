import { ExternalLink, Loader2, Rocket } from 'lucide-react'

import { EmptyState } from '@/components/primitives/empty-state'
import { StatusChip } from '@/components/primitives/status-chip'
import { DEPLOY_ACTION, runningKeyFor } from '@/lib/running-key'
import { runStatusLabel, runStatusTone } from '@/lib/run-status'
import { stackLabel } from '@/lib/workspace'
import type { Inspection, ScriptRun, Workspace } from '@/types'

export function DeployView({
  deployWorkspace,
  error,
  inspection,
  isLoading,
  latestRunByWorkspace,
  navigateToProject,
  runningKey,
  workspaces,
}: {
  deployWorkspace: (workspace: Workspace) => void
  error: string
  inspection: Record<string, Inspection>
  isLoading: boolean
  latestRunByWorkspace: Map<string, ScriptRun>
  navigateToProject: (workspace: Workspace) => void
  runningKey: string
  workspaces: Workspace[]
}) {
  const deployables = workspaces.filter((workspace) => Boolean(workspace.deploy))

  return (
    <main className="min-w-0 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">部署管理</h2>
          <p className="mt-0.5 text-sm text-zinc-500">Cloudflare Workers 一键部署 · {deployables.length} 个可部署项目</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}

      {deployables.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
          <EmptyState
            isLoading={isLoading}
            hint="没有可部署到 Cloudflare Workers 的 package。在 package.json 中添加 build 脚本即可。"
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3">项目</th>
                <th className="px-4 py-3">技术栈</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">最近部署</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {deployables.map((workspace) => {
                const deploy = workspace.deploy!
                const latestRun = latestRunByWorkspace.get(workspace.relativePath)
                const latestDeploy =
                  latestRun?.kind === 'deploy' && latestRun.workspaceRelativePath === workspace.relativePath
                    ? latestRun
                    : undefined
                const deployStarting = runningKey === runningKeyFor(workspace, DEPLOY_ACTION)
                const stack = inspection[workspace.relativePath]?.stack

                return (
                  <tr key={workspace.relativePath} className="transition hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <button
                        className="block text-left"
                        onClick={() => navigateToProject(workspace)}
                        type="button"
                      >
                        <span className="block font-medium text-zinc-950 hover:underline">{workspace.name}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {stack ? (
                        <StatusChip tone="neutral">{stackLabel(stack)}</StatusChip>
                      ) : (
                        <span className="text-xs text-zinc-400">未知</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-sky-700">{deploy.projectName}</span>
                    </td>
                    <td className="px-4 py-3">
                      {latestDeploy ? (
                        <div className="flex items-center gap-2">
                          <StatusChip tone={runStatusTone(latestDeploy.status)}>
                            {runStatusLabel(latestDeploy.status)}
                          </StatusChip>
                          <span className="text-xs text-zinc-400">
                            {new Date(latestDeploy.startedAt).toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-400">尚未部署</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                          href={deploy.url}
                          rel="noreferrer"
                          target="_blank"
                          title="打开已部署站点"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-sky-600 px-2.5 text-xs font-medium text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={deployStarting}
                          onClick={() => deployWorkspace(workspace)}
                          type="button"
                        >
                          {deployStarting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Rocket className="h-3.5 w-3.5" />
                          )}
                          部署
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
