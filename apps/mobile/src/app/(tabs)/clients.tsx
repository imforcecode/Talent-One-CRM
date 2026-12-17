import { RequirePermission } from '../../components/RequirePermission'
import { ClientsScreen } from '../../features/sales/ClientsScreen'

export default function Clients() {
  return <RequirePermission permission="leads.edit"><ClientsScreen /></RequirePermission>
}
