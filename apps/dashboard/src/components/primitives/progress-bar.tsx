import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export function ProgressBar({ tone = 'primary', value }: { tone?: 'primary' | 'warning'; value: number }) {
  const width = Math.min(100, Math.max(0, value))
  const indicator = tone === 'warning' ? 'bg-amber-500' : 'bg-zinc-900'

  return (
    <Progress value={width} className="bg-zinc-100" indicatorClassName={cn(indicator)} />
  )
}
