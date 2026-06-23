import type { PackageFilter } from '@/types'
import { MetricCard } from '@/components/primitives/metric-card'

export function Metrics({
  activeFilter,
  metrics,
  onFilterChange,
}: {
  activeFilter: PackageFilter
  metrics: { packages: number; scripts: number; running: number; deployable: number; failed: number }
  onFilterChange: (filter: PackageFilter) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      <MetricCard
        active={activeFilter === 'all'}
        label="当前项目"
        onClick={() => onFilterChange('all')}
        value={metrics.packages}
      />
      <MetricCard label="脚本总数" value={metrics.scripts} />
      <MetricCard
        active={activeFilter === 'running'}
        accent={metrics.running ? 'text-emerald-600' : undefined}
        label="运行中"
        onClick={() => onFilterChange(activeFilter === 'running' ? 'all' : 'running')}
        value={metrics.running}
      />
      <MetricCard
        active={activeFilter === 'deployable'}
        accent={metrics.deployable ? 'text-sky-600' : undefined}
        label="可部署"
        onClick={() => onFilterChange(activeFilter === 'deployable' ? 'all' : 'deployable')}
        value={metrics.deployable}
      />
      <MetricCard accent={metrics.failed ? 'text-red-600' : undefined} label="失败运行" value={metrics.failed} />
    </div>
  )
}
