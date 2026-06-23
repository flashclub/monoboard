import type { RunStatus, Tone } from '@/types'

export function runStatusLabel(status: RunStatus): string {
  if (status === 'running') return '运行中'
  if (status === 'completed') return '已完成'
  if (status === 'failed') return '失败'
  if (status === 'stopped') return '已停止'
  return status
}

export function runStatusTone(status: RunStatus): Tone {
  if (status === 'running') return 'info'
  if (status === 'completed') return 'success'
  if (status === 'stopped') return 'warning'
  if (status === 'failed') return 'danger'
  return 'neutral'
}
