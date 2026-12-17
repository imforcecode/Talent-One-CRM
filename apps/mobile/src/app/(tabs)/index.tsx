import { useUser } from '../../auth/session'
import { DashboardScreen } from '../../features/dashboard/DashboardScreen'
import { SalesDashboardScreen } from '../../features/sales/SalesDashboardScreen'
import { HrDashboardScreen } from '../../features/hiring/HrDashboardScreen'

export default function Home() {
  const role = useUser().role
  if (role === 'sales') return <SalesDashboardScreen />
  if (role === 'hr') return <HrDashboardScreen />
  return <DashboardScreen />
}
