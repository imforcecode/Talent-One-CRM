import { useUser } from '../../auth/session'
import { DashboardScreen } from '../../features/dashboard/DashboardScreen'
import { SalesDashboardScreen } from '../../features/sales/SalesDashboardScreen'

export default function Home() {
  return useUser().role === 'sales' ? <SalesDashboardScreen /> : <DashboardScreen />
}
