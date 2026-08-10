import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function SidebarButton({
  active,
  icon,
  label,
  onClick,
  value,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
  value?: string
}) {
  return (
    <button
      className={cn(
        'flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition',
        active ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100',
      )}
      onClick={onClick}
      type="button"
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {value ? (
        <span className={cn('text-xs', active ? 'text-zinc-300' : 'text-zinc-400')}>{value}</span>
      ) : null}
    </button>
  )
}
