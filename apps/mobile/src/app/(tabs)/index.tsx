import { useUser } from '../../auth/session'
import { DashboardScreen } from '../../features/dashboard/DashboardScreen'
import { SalesDashboardScreen } from '../../features/sales/SalesDashboardScreen'
import { HrDashboardScreen } from '../../features/hiring/HrDashboardScreen'
import { ManagementDashboardScreen } from '../../features/management/ManagementDashboardScreen'
import { ItAdminDashboardScreen } from '../../features/admin/ItAdminDashboardScreen'

export default function Home() {
  const role = useUser().role
  if (role === 'sales') return <SalesDashboardScreen />
  if (role === 'hr') return <HrDashboardScreen />
  if (role === 'management') return <ManagementDashboardScreen />
  if (role === 'it_admin') return <ItAdminDashboardScreen />
  return <DashboardScreen />
}
