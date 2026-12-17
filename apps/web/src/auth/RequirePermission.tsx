import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { can, type Permission } from '@shared/permissions'
import { useUser } from './session'

/**
 * Sends anyone without the permission back to their dashboard, even if they
 * type the address. The server refuses the data too; this keeps the app honest.
 */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  return can(useUser().role, permission) ? <>{children}</> : <Navigate to="/" replace />
}
