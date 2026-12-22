import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { canOpen } from '../config/navigation'
import { useUser } from './session'

/** Keeps each department on its own pages, even when someone types an address or follows an old link. */
export function RequireNav({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return canOpen(useUser().role, pathname) ? <>{children}</> : <Navigate to="/" replace state={{ denied: true }} />
}
