import { RequirePermission } from '../../components/RequirePermission'
import { SignalScreen } from '../../features/hiring/SignalScreen'

export default function Signal() {
  return <RequirePermission permission="signals.view"><SignalScreen /></RequirePermission>
}
