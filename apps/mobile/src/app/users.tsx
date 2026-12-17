import { RequirePermission } from '../components/RequirePermission'
import { UsersScreen } from '../features/admin/UsersScreen'

export default function Users() {
  return <RequirePermission permission="admin.manage"><UsersScreen /></RequirePermission>
}
