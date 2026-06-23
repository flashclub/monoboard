import type { Workspace } from '@/types'

/** Build the runningKey for a script run or a deploy. Used to track in-flight actions. */
export function runningKeyFor(workspace: Workspace, action: string): string {
  return `${workspace.relativePath}:${action}`
}

export const DEPLOY_ACTION = 'deploy'
