import { useUser } from '../../auth/session'
import { nowStamp } from '../../lib/id'

/** Who is acting, for every admin action and its audit line. */
export function useActor() {
  const u = useUser()
  return () => ({ by: u.role, byName: u.name, byEmail: u.email, at: nowStamp() })
}
