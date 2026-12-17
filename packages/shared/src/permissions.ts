// What each department may do, beyond which pages it sees. The apps use
// can() to show or hide controls; the reducer checks it too, and the server
// will apply the same table to every request.

import type { Role } from './types'

export type Permission = 'candidates.add'

const MATRIX: Record<Permission, Role[]> = {
  /** Only recruiters bring new people into the talent pool. */
  'candidates.add': ['recruitment'],
}

export function can(role: Role | undefined, permission: Permission): boolean {
  return !!role && MATRIX[permission].includes(role)
}

export const PERMISSION_DENIED: Record<Permission, string> = {
  'candidates.add': 'Only recruiters can add candidates.',
}
