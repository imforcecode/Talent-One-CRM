import { Plus, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router'
import {
  firstName, getLeaderboard, getPipelineTrend, greeting, longDate,
} from '@shared/recruiter-dashboard'
import { agendaToday, daySummary, recruiterKpis } from '@shared/recruiter-day'
import { useRecruitment } from '../state/recruitment'
import { useUser } from '../auth/session'
import { Button } from '../components/ui'
import { KpiCards } from '../features/dashboard/KpiCards'
import { TalentSearch } from '../features/dashboard/TalentSearch'
import { TodayAgenda } from '../features/dashboard/TodayAgenda'
import { RepliesToReview } from '../features/dashboard/RepliesToReview'
import { PipelineSnapshot } from '../features/dashboard/PipelineSnapshot'
import { can } from '@shared/permissions'
import { TeamLeaderboard } from '../features/dashboard/TeamLeaderboard'
import { SalesDashboard } from '../features/sales/SalesDashboard'
import { HrDashboard } from '../features/hiring/HrDashboard'
import { ManagementDashboard } from '../features/management/ManagementDashboard'
import { ItAdminDashboard } from '../features/admin/ItAdminDashboard'

export function Dashboard() {
  const currentUser = useUser()
  if (currentUser.role === 'sales') return <SalesDashboard />
  if (currentUser.role === 'hr') return <HrDashboard />
  if (currentUser.role === 'management') return <ManagementDashboard />
  if (currentUser.role === 'it_admin') return <ItAdminDashboard />
  return <RecruiterDashboard />
}

function RecruiterDashboard() {
  const currentUser = useUser()
  const navigate = useNavigate()
  const { state } = useRecruitment()

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight">
            {greeting()}, {firstName(currentUser)}
          </h1>
          <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5">
            {longDate()} · {daySummary(state)}
          </p>
        </div>
        <div className="flex gap-2">
          {can(currentUser.role, 'candidates.add') && <Button className="flex-1 sm:flex-none" onClick={() => navigate('/candidates?add=1')}><Plus size={15} /> Add candidate</Button>}
          <Button variant="primary" className="flex-1 sm:flex-none" onClick={() => navigate('/matches')}><Sparkles size={15} /> Find talent for a job</Button>
        </div>
      </div>

      <KpiCards kpis={recruiterKpis(state)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <TalentSearch />
          <PipelineSnapshot trend={getPipelineTrend()} />
        </div>
        <div className="space-y-4 min-w-0">
          <TodayAgenda items={agendaToday(state)} />
          <RepliesToReview />
          <TeamLeaderboard entries={getLeaderboard()} me={currentUser.name} />
        </div>
      </div>
    </div>
  )
}
