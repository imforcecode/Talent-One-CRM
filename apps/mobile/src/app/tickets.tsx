import { RequirePermission } from '../components/RequirePermission'
import { TicketsScreen } from '../features/admin/TicketsScreen'

export default function Tickets() {
  return <RequirePermission permission="tickets.manage"><TicketsScreen /></RequirePermission>
}
