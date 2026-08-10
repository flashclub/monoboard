import { Loader2 } from 'lucide-react'

export function EmptyState({
  isLoading = false,
  hint,
}: {
  isLoading?: boolean
  hint?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-zinc-400">
      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
      ) : (
        <p>{hint || '暂无数据。'}</p>
      )}
    </div>
  )
}
