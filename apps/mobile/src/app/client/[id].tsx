import { Redirect } from 'expo-router'
import { can } from '@shared/permissions'
import { useSession } from '../../auth/session'
import { ClientScreen } from '../../features/sales/ClientScreen'

/** Sales and managers own clients; Recruitment opens the one a won deal was handed over with. HR doesn't. */
export default function Client() {
  const { user, ready } = useSession()
  if (!ready || !user) return null
  return can(user.role, 'leads.edit') || user.role === 'recruitment' ? <ClientScreen /> : <Redirect href="/" />
}
