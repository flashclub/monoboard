import { cn } from '@/lib/utils'

export function MetricCard({
  accent,
  active,
  label,
  onClick,
  value,
}: {
  accent?: string
  active?: boolean
  label: string
  onClick?: () => void
  value: number
}) {
  const Component = onClick ? 'button' : 'div'

  return (
    <Component
      className={cn(
        'flex flex-col gap-1 rounded-lg border px-4 py-3 text-left shadow-sm transition',
        active ? 'border-zinc-400 bg-zinc-100' : 'border-zinc-200 bg-white hover:border-zinc-300',
      )}
      onClick={onClick}
      type={onClick ? 'button' : undefined}
    >
      <span className="text-xs font-medium text-zinc-500">{label}</span>
      <span className={cn('text-2xl font-bold tracking-tight', accent || 'text-zinc-950')}>{value}</span>
    </Component>
  )
}
