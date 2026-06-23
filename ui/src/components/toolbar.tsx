import { Grid2X2, List, Search } from 'lucide-react'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { PackageFilter, SortMode, ViewMode } from '@/types'

export function Toolbar({
  filter,
  query,
  resultCount,
  setFilter,
  setQuery,
  setSortMode,
  setViewMode,
  sortMode,
  viewMode,
}: {
  filter: PackageFilter
  query: string
  resultCount: number
  setFilter: (filter: PackageFilter) => void
  setQuery: (query: string) => void
  setSortMode: (sortMode: SortMode) => void
  setViewMode: (viewMode: ViewMode) => void
  sortMode: SortMode
  viewMode: ViewMode
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
        <Input
          className="h-9 pl-8"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索 package 或路径..."
          value={query}
        />
      </div>

      <Select onValueChange={(value) => setFilter(value as PackageFilter)} value={filter}>
        <SelectTrigger className="h-9 w-[130px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部状态</SelectItem>
          <SelectItem value="running">运行中</SelectItem>
          <SelectItem value="deployable">可部署</SelectItem>
          <SelectItem value="idle">空闲</SelectItem>
        </SelectContent>
      </Select>

      <Select onValueChange={(value) => setSortMode(value as SortMode)} value={sortMode}>
        <SelectTrigger className="h-9 w-[130px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="activity">按活跃度</SelectItem>
          <SelectItem value="scripts">按脚本数</SelectItem>
          <SelectItem value="deploy">按部署</SelectItem>
          <SelectItem value="name">按名称</SelectItem>
        </SelectContent>
      </Select>

      <div className="inline-flex h-9 overflow-hidden rounded-md border border-zinc-200 bg-white shadow-sm">
        <button
          className={cn(
            'inline-flex w-9 items-center justify-center',
            viewMode === 'cards' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-500 hover:bg-zinc-50',
          )}
          onClick={() => setViewMode('cards')}
          title="Card view"
          type="button"
        >
          <Grid2X2 className="h-4 w-4" />
        </button>
        <button
          className={cn(
            'inline-flex w-9 items-center justify-center border-l border-zinc-200',
            viewMode === 'list' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-500 hover:bg-zinc-50',
          )}
          onClick={() => setViewMode('list')}
          title="List view"
          type="button"
        >
          <List className="h-4 w-4" />
        </button>
      </div>

      <span className="text-sm text-zinc-500">显示 {resultCount} 个</span>
    </div>
  )
}
