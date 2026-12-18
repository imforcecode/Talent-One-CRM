import { RequirePermission } from '../components/RequirePermission'
import { SecurityScreen } from '../features/admin/SecurityScreen'

export default function Security() {
  return <RequirePermission permission="admin.manage"><SecurityScreen /></RequirePermission>
}
