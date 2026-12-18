import { RequirePermission } from '../components/RequirePermission'
import { AuditScreen } from '../features/admin/AuditScreen'

export default function Audit() {
  return <RequirePermission permission="admin.manage"><AuditScreen /></RequirePermission>
}
