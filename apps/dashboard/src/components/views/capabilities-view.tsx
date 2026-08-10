import { Boxes, CheckCircle2, CircleDashed, Package, Users } from 'lucide-react'

import { StatusChip } from '@/components/primitives/status-chip'
import { summarizeCapabilities } from '@/lib/capabilities'
import type { Workspace } from '@/types'

export function CapabilitiesView({ workspaces }: { workspaces: Workspace[] }) {
  const capabilities = summarizeCapabilities(workspaces)
  const readyCount = capabilities.filter((capability) => capability.providers.length > 0).length

  return (
    <main className="min-w-0 space-y-5">
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 px-5 py-6 text-white shadow-sm md:px-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-zinc-200">
              <Boxes className="h-3.5 w-3.5" />
              Monorepo 基础设施
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">共享一次，所有产品复用</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">
              把研究、数据和公共 API 封装为独立 workspace。SaaS 与 API 产品通过 workspace 依赖直接复用。
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-2xl font-semibold tabular-nums">{readyCount}/{capabilities.length}</p>
            <p className="mt-0.5 text-xs text-zinc-400">基础能力已接入</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {capabilities.map((capability) => {
          const ready = capability.providers.length > 0

          return (
            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm" key={capability.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={
                      ready
                        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700'
                        : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500'
                    }
                  >
                    {ready ? <CheckCircle2 className="h-5 w-5" /> : <CircleDashed className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-zinc-950">{capability.label}</h3>
                    <p className="mt-1 text-sm leading-5 text-zinc-500">{capability.description}</p>
                  </div>
                </div>
                <StatusChip tone={ready ? 'success' : 'neutral'}>{ready ? '可复用' : '待接入'}</StatusChip>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <Package className="h-3.5 w-3.5" /> 提供方
                  </dt>
                  <dd className="mt-1 truncate text-sm font-medium text-zinc-800">
                    {capability.providers.map((workspace) => workspace.name).join('、') || '尚未创建 workspace'}
                  </dd>
                </div>
                <div className="rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <Users className="h-3.5 w-3.5" /> 使用项目
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-800">{capability.consumers.length} 个</dd>
                </div>
              </dl>

              {!ready ? (
                <div className="mt-4 rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2.5">
                  <p className="text-xs leading-5 text-zinc-500">
                    在共享 package 的 <code className="font-mono text-zinc-700">monoboard.capabilities</code> 中声明
                    <code className="ml-1 font-mono text-zinc-700">{capability.id}</code> 后自动接入。
                  </p>
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    </main>
  )
}
