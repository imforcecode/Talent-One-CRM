import type { ReactNode } from 'react'
import { Redirect } from 'expo-router'
import { can, type Permission } from '@shared/permissions'
import { useSession } from '../auth/session'

/** Sends anyone without the permission back home, even from a deep link. */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { user, ready } = useSession()
  if (!ready || !user) return null
  return can(user.role, permission) ? <>{children}</> : <Redirect href="/" />
}
