export function InspectorMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-zinc-200 bg-white p-3">
      <span className="text-xs text-zinc-500">{label}</span>
      <p className="mt-1 truncate font-medium tabular-nums text-zinc-900">{value}</p>
    </div>
  )
}
