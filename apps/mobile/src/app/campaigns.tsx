import { RequirePermission } from '../components/RequirePermission'
import { CampaignsScreen } from '../features/sales/CampaignsScreen'

export default function Campaigns() {
  return <RequirePermission permission="campaigns.send"><CampaignsScreen /></RequirePermission>
}
