import { RequirePermission } from '../../components/RequirePermission'
import { HiringScreen } from '../../features/hiring/HiringScreen'

export default function Hiring() {
  return <RequirePermission permission="signals.view"><HiringScreen /></RequirePermission>
}
