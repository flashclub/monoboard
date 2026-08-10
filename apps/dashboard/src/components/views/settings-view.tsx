import { useState } from 'react'
import { CheckCircle2, Cloud, CloudOff, Loader2, Terminal } from 'lucide-react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { CATEGORY_LABELS, CHECK_ITEMS, ITEMS_BY_CATEGORY, itemsForCategory } from '@/lib/checklist-defs'
import type { CloudflareStatus } from '@/types'

const SEVERITY_LABEL: Record<string, string> = { high: '高', medium: '中', low: '低' }
const SEVERITY_DOT: Record<string, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-500',
  low: 'bg-zinc-400',
}

export function SettingsView({
  cloudflare,
  targetRepo,
  version,
}: {
  cloudflare: CloudflareStatus
  targetRepo: string
  version: string
}) {
  const [tab, setTab] = useState('checks')

  return (
    <main className="min-w-0 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-zinc-950">设置</h2>
        <p className="mt-0.5 text-sm text-zinc-500">检查项说明与环境信息</p>
      </div>

      <Tabs onValueChange={setTab} value={tab}>
        <TabsList>
          <TabsTrigger value="checks">检查项说明</TabsTrigger>
          <TabsTrigger value="projects">项目配置</TabsTrigger>
          <TabsTrigger value="env">环境信息</TabsTrigger>
        </TabsList>

        <TabsContent value="checks">
          <ChecksTab />
        </TabsContent>

        <TabsContent value="env">
          <EnvTab cloudflare={cloudflare} targetRepo={targetRepo} version={version} />
        </TabsContent>

        <TabsContent value="projects">
          <ProjectConfigTab />
        </TabsContent>
      </Tabs>
    </main>
  )
}

function ProjectConfigTab() {
  const example = `{
  "name": "@acme/research",
  "description": "Shared product research tools",
  "monoboard": {
    "category": "library",
    "stage": "live",
    "capabilities": [
      {
        "id": "keyword-research",
        "label": "关键词分析与研究",
        "description": "统一关键词发现、清洗和评分"
      }
    ]
  }
}`

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="max-w-2xl">
        <h3 className="text-sm font-semibold text-zinc-900">用 package.json 描述项目</h3>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          MonoBoard 保持只读，不另外维护一份项目数据库。分类、阶段和共享能力跟随 workspace 一起提交和评审。
        </p>
      </div>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-zinc-950 p-4 text-xs leading-6 text-zinc-200">
        <code>{example}</code>
      </pre>
      <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
        <ConfigHint label="category" value="saas / api / app / library / cli" />
        <ConfigHint label="stage" value="planning / building / live / paused" />
        <ConfigHint label="capabilities" value="该 workspace 对外提供的公共能力" />
      </div>
    </section>
  )
}

function ConfigHint({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2.5">
      <p className="font-mono text-xs font-medium text-zinc-700">{label}</p>
      <p className="mt-1 text-xs leading-5 text-zinc-500">{value}</p>
    </div>
  )
}

function ChecksTab() {
  const categories = Object.keys(ITEMS_BY_CATEGORY)

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-500">
        检查项为固定标准集合，由后端自动检测（文件/配置存在性），无需手动勾选。不同类别适用不同检查项子集。
      </p>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {categories.map((category) => {
          const items = itemsForCategory(category)
          return (
            <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm" key={category}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900">{CATEGORY_LABELS[category]}</h3>
                <span className="text-xs text-zinc-400">{items.length} 项</span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {items.map((item) => (
                  <li className="flex items-start gap-2 text-xs" key={item.key}>
                    <span className={cn('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', SEVERITY_DOT[item.severity])} />
                    <div className="min-w-0">
                      <span className="font-medium text-zinc-800">
                        {item.label}
                        <span className="ml-1 text-zinc-400">{SEVERITY_LABEL[item.severity]}</span>
                      </span>
                      <p className="text-zinc-500">{item.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      {/* Severity legend */}
      <div className="flex items-center gap-4 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
        <span className="font-medium">严重等级：</span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> 高（关键项）
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> 中（建议项）
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" /> 低（可选）
        </span>
      </div>
    </div>
  )
}

function EnvTab({
  cloudflare,
  targetRepo,
  version,
}: {
  cloudflare: CloudflareStatus
  targetRepo: string
  version: string
}) {
  const reasonLabel: Record<string, string> = {
    'wrangler-not-found': '未检测到 wrangler，请先安装：npm i -g wrangler',
    timeout: '检测超时（wrangler whoami 联网验证未在 10 秒内返回）',
    'parse-error': 'wrangler 返回无法解析',
  }

  return (
    <div className="space-y-4">
      {/* Cloudflare connection */}
      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-zinc-900">Cloudflare 连接</h3>
        <div className="mt-3 flex items-start gap-3">
          {cloudflare.loggedIn ? (
            <>
              <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  已连接
                </p>
                {cloudflare.email ? <p className="mt-1 text-xs text-zinc-500">{cloudflare.email}</p> : null}
                {cloudflare.accounts && cloudflare.accounts.length > 0 ? (
                  <p className="mt-0.5 text-xs text-zinc-500">
                    账户：{cloudflare.accounts.map((a) => a.name).join('、')}
                  </p>
                ) : null}
              </div>
            </>
          ) : cloudflare.reason === 'timeout' ? (
            <>
              <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-zinc-400" />
              <div>
                <p className="text-sm font-medium text-zinc-600">检测中…</p>
                <p className="mt-1 text-xs text-zinc-500">wrangler whoami 正在联网验证，请稍候</p>
              </div>
            </>
          ) : (
            <>
              <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-amber-700">未连接</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {cloudflare.reason === 'wrangler-not-found'
                    ? reasonLabel['wrangler-not-found']
                    : (cloudflare.reason && reasonLabel[cloudflare.reason]) || '运行 `wrangler login` 登录 Cloudflare 账户后再部署。'}
                </p>
                {cloudflare.reason !== 'wrangler-not-found' && cloudflare.reason !== 'parse-error' ? (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-700">
                    <Terminal className="h-3 w-3" />
                    wrangler login
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </section>

      {/* General info */}
      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-zinc-900">环境信息</h3>
        <dl className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          <div className="flex items-center justify-between rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2">
            <dt className="text-zinc-500">MonoBoard 版本</dt>
            <dd className="font-mono text-zinc-800">v{version}</dd>
          </div>
          <div className="flex items-center justify-between rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2">
            <dt className="text-zinc-500">检查项总数</dt>
            <dd className="font-mono text-zinc-800">{CHECK_ITEMS.length}</dd>
          </div>
          <div className="flex items-center justify-between rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2 md:col-span-2">
            <dt className="text-zinc-500">目标仓库</dt>
            <dd className="truncate font-mono text-xs text-zinc-800">{targetRepo || '未连接'}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
