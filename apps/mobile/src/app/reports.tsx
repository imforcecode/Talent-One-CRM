import { RequirePermission } from '../components/RequirePermission'
import { ReportsScreen } from '../features/hiring/ReportsScreen'

export default function Reports() {
  return <RequirePermission permission="signals.view"><ReportsScreen /></RequirePermission>
}
