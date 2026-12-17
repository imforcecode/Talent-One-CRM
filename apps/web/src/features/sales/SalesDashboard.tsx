import { Link, useNavigate } from 'react-router'
import { CalendarDays, Plus, Send } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { eventsOn } from '@shared/recruitment'
import { filterLeads, getSalesTrend, salesKpis, salesLeaderboard } from '@shared/sales'
import { randShort } from '@shared/insights'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineSnapshot } from '../dashboard/PipelineSnapshot'
import { RepliesToReview } from '../dashboard/RepliesToReview'
import { LinkChips } from '../../components/LinkChips'
import { LeadSpotter } from './LeadSpotter'
import { CompanyTile, NextStep, StagePill } from './bits'

export function SalesDashboard() {
  const user = useUser()
  const navigate = useNavigate()
  const { state } = useRecruitment()
  const nextSteps = filterLeads(state.leads, { view: 'My leads', query: '', me: state.userId, today: TODAY }).filter((l) => l.nextStep).slice(0, 6)
  const today = eventsOn(state, TODAY)

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight">{greeting()}, {firstName(user)}</h1>
          <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5">
            {longDate()} · {today.length} {today.length === 1 ? 'meeting' : 'meetings'} today · {nextSteps.filter((l) => l.nextDue && l.nextDue <= TODAY).length} follow-ups due
          </p>
        </div>
        <div className="flex gap-2">
          {can(user.role, 'campaigns.send') && <Button className="flex-1 sm:flex-none" onClick={() => navigate('/campaigns?new=1')}><Send size={15} /> New campaign</Button>}
          {can(user.role, 'leads.add') && <Button variant="primary" className="flex-1 sm:flex-none" onClick={() => navigate('/leads?add=1')}><Plus size={15} /> New lead</Button>}
        </div>
      </div>

      <KpiCards kpis={salesKpis(state, state.userId, TODAY)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader title="Next steps" action={<Link to="/leads?view=Needs+follow-up" className="text-[12px] text-[#1D4ED8] font-medium">All follow-ups</Link>} />
            <ul className="px-3 pb-3">
              {nextSteps.map((l) => (
                <li key={l.id}>
                  <Link to={`/leads/${l.id}`} className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-[#FBFAF8]">
                    <CompanyTile name={l.company} size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold truncate">{l.company}</div>
                      <div className="text-[12px] text-[#686661] truncate">{l.contact.name} · {l.roles}</div>
                    </div>
                    <div className="hidden sm:block w-28"><StagePill stage={l.stage} /></div>
                    <div className="w-36 text-right sm:text-left"><NextStep lead={l} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <PipelineSnapshot trend={getSalesTrend()} title="Sales activity, last 8 weeks" link={{ to: '/leads', label: 'Open leads' }} />
          <LeadSpotter limit={4} />
        </div>
        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Today" icon={<CalendarDays size={15} className="text-[#686661]" />} action={<Link to="/calendar" className="text-[12px] text-[#1D4ED8] font-medium">Calendar</Link>} />
            {today.length === 0 ? <p className="px-5 pb-5 text-[13px] text-[#686661]">Nothing booked today.</p> : (
              <ol className="px-5 pb-4 space-y-3">
                {today.map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <span className="w-12 text-[12.5px] font-semibold tabular-nums pt-0.5">{e.start}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold">{e.title}</div>
                      <div className="text-[12px] text-[#686661] mb-1.5">{e.with}{e.where ? ` · ${e.where}` : ''}</div>
                      <LinkChips links={e.links} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <RepliesToReview />
          <SalesTeamCard me={state.userId} />
        </div>
      </div>
    </div>
  )
}

export function SalesTeamCard({ me }: { me: string }) {
  const { state } = useRecruitment()
  const rows = salesLeaderboard('December', state.board)
  return (
    <Card>
      <CardHeader title="Sales leaderboard · December" action={<Link to="/leaderboard" className="text-[12px] text-[#1D4ED8] font-medium">Full board</Link>} />
      <ul className="px-3 pb-3">
        {rows.map((r) => (
          <li key={r.rep.id} className={`flex items-center gap-3 px-2 py-2 rounded-xl ${r.rep.id === me ? 'bg-[#EEF4FF]' : ''}`}>
            <span className="w-5 text-[12px] font-semibold text-[#8A877F]">{r.rank}</span>
            <Avatar initials={r.rep.initials} color={r.rep.color} size={30} />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold">{r.rep.name}{r.rep.id === me && <span className="text-[#1D4ED8] font-medium"> · you</span>}</div>
              <div className="text-[11.5px] text-[#8A877F]">{r.won} won · {r.calls} calls</div>
            </div>
            <Pill tone={r.goalPct >= 60 ? 'green' : 'neutral'}>{randShort(r.wonValue)}</Pill>
          </li>
        ))}
      </ul>
    </Card>
  )
}
