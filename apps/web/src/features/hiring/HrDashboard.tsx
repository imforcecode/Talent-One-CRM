import { Link } from 'react-router'
import { Radar, Send } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { scoutKpis } from '@shared/scout'
import { repOf, stageInfo } from '@shared/sales'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { CompanyTile } from '../sales/bits'
import { ScoutPreview } from './ScoutPreview'

/** HR: find companies that are hiring and hand them to Sales. No candidates or CVs here. */
export function HrDashboard() {
  const user = useUser()
  const { state } = useRecruitment()
  const handed = state.signals.filter((s) => s.status === 'handed' && s.leadId)
    .map((s) => ({ s, lead: state.leads.find((l) => l.id === s.leadId) }))
  const tasks = state.tasks.filter((t) => !t.done && t.due <= TODAY)

  return (
    <div className="max-w-375 mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">{greeting()}, {firstName(user)}</h1>
          <p className="text-[13px] text-[#686661]">{longDate()} · find companies that are hiring, and hand them to Sales</p>
        </div>
        <Link to="/hiring"><Button variant="primary"><Radar size={15} /> Companies hiring</Button></Link>
      </div>
      <KpiCards kpis={scoutKpis(state, TODAY)} />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4 items-start">
        <div className="xl:col-span-2 min-w-0"><ScoutPreview limit={6} /></div>
        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Handed to Sales" icon={<Send size={15} className="text-[#4F46E5]" />} />
            <ul className="px-5 pb-5 space-y-2.5">
              {handed.length === 0 && <li className="text-[13px] text-[#686661]">Nothing handed over yet.</li>}
              {handed.map(({ s, lead }) => (
                <li key={s.id} className="flex items-center gap-3">
                  <CompanyTile name={s.company} size={32} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold truncate">{s.company}</div>
                    <div className="text-[11.5px] text-[#8A877F] truncate">{repOf(lead?.ownerId ?? '')?.name ?? 'Sales'} · {s.roles}</div>
                  </div>
                  {lead && <Pill tone={stageInfo(lead.stage).tone}>{stageInfo(lead.stage).label}</Pill>}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Today" action={<Link to="/calendar" className="text-[12.5px] font-semibold text-[#4F46E5] hover:underline">Calendar</Link>} />
            <ul className="px-5 pb-5 space-y-2 text-[13px]">
              {tasks.length === 0 && <li className="text-[#686661]">No tasks due.</li>}
              {tasks.map((t) => <li key={t.id} className="flex items-center justify-between gap-2"><span>{t.title}</span>{t.priority === 'High' && <Pill tone="amber">High</Pill>}</li>)}
            </ul>
          </Card>
          <Card className="p-5 text-[12.5px] text-[#686661]">
            <b className="text-[#3D3B37]">Candidates stay with Recruitment.</b> HR sees how many people in the pool fit a company's posts, never their CVs or details.
          </Card>
        </div>
      </div>
    </div>
  )
}
