import type { Workspace } from '@/types'

export interface CapabilitySummary {
  id: string
  label: string
  description: string
  providers: Workspace[]
  consumers: Workspace[]
}

const BASE_CAPABILITIES = [
  {
    id: 'keyword-research',
    label: '关键词分析与研究',
    description: '统一关键词发现、清洗、评分和研究结果输出。',
  },
  {
    id: 'public-api',
    label: '公共 API 调用',
    description: '集中处理第三方 API 的鉴权、请求和错误边界。',
  },
]

export function summarizeCapabilities(workspaces: Workspace[]): CapabilitySummary[] {
  const summaries = new Map<string, CapabilitySummary>(
    BASE_CAPABILITIES.map((capability) => [capability.id, { ...capability, providers: [], consumers: [] }]),
  )

  for (const workspace of workspaces) {
    for (const capability of workspace.capabilities || []) {
      const current = summaries.get(capability.id) || {
        id: capability.id,
        label: capability.label,
        description: capability.description || '由 monorepo 内的共享 workspace 提供。',
        providers: [],
        consumers: [],
      }

      current.label = capability.label || current.label
      current.description = capability.description || current.description
      current.providers.push(workspace)
      summaries.set(capability.id, current)
    }
  }

  for (const summary of summaries.values()) {
    const providerNames = new Set(summary.providers.map((provider) => provider.name))
    summary.consumers = workspaces.filter((workspace) =>
      (workspace.dependencies || []).some((dependency) => providerNames.has(dependency)),
    )
  }

  return [...summaries.values()].sort((a, b) => {
    return Number(b.providers.length > 0) - Number(a.providers.length > 0) || a.label.localeCompare(b.label)
  })
}
