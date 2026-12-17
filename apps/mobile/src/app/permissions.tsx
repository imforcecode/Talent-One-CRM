import { RequirePermission } from '../components/RequirePermission'
import { PermissionsScreen } from '../features/admin/PermissionsScreen'

export default function Permissions() {
  return <RequirePermission permission="admin.manage"><PermissionsScreen /></RequirePermission>
}
