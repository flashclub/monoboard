import { Badge, type BadgeProps } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Tone } from '@/types'

const toneClass: Record<Tone, string> = {
  neutral: 'border-zinc-200 bg-zinc-100 text-zinc-600',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  danger: 'border-red-200 bg-red-50 text-red-700',
  info: 'border-sky-200 bg-sky-50 text-sky-700',
}

export function StatusChip({ children, tone }: { children: string; tone: Tone }) {
  // tone drives bespoke colors, so we bypass the shadcn variant set with `outline`.
  return (
    <Badge variant={'outline' satisfies BadgeProps['variant']} className={cn('shrink-0', toneClass[tone])}>
      {children}
    </Badge>
  )
}
