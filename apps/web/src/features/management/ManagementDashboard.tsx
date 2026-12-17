import { Link } from 'react-router'
import { AlertTriangle, FileSignature, Radar } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { managementKpis } from '@shared/management'
import { getSalesTrend, randCompact } from '@shared/sales'
import { SLA_STATUS_LABEL, SLA_STATUS_TONE, estimatedFees, policyFlags, slaInbox } from '@shared/sla'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineSnapshot } from '../dashboard/PipelineSnapshot'
import { CompanyTile } from '../sales/bits'
import { SalesTeamCard } from '../sales/SalesDashboard'
import { ScoutPreview } from '../hiring/ScoutPreview'

/** Management: the whole team's sales, approvals and companies hiring. Candidates stay with Recruitment. */
export function ManagementDashboard() {
  const user = useUser()
  const { state } = useRecruitment()
  const waiting = slaInbox(state, user.role, user.name)

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight">{greeting()}, {firstName(user)}</h1>
          <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5">
            {longDate()} · {waiting.length} {waiting.length === 1 ? 'proposal' : 'proposals'} waiting for your approval
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/reports" className="flex-1 sm:flex-none"><Button className="w-full">Reports</Button></Link>
          <Link to="/proposals" className="flex-1 sm:flex-none"><Button variant="primary" className="w-full"><FileSignature size={15} /> Proposals</Button></Link>
        </div>
      </div>

      <KpiCards kpis={managementKpis(state, TODAY, user.name)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader title="Waiting for your approval" icon={<FileSignature size={15} className="text-[#6D28D9]" />} action={<Link to="/proposals" className="text-[12px] text-[#1D4ED8] font-medium">All proposals</Link>} />
            {waiting.length === 0 ? <p className="px-5 pb-5 text-[13px] text-[#686661]">Nothing waiting. You're up to date.</p> : (
              <ul className="px-3 pb-3">
                {waiting.map((p) => (
                  <li key={p.id}>
                    <Link to={`/leads/${p.leadId}`} className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-[#FBFAF8]">
                      <CompanyTile name={p.company} size={36} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-semibold truncate">{p.company}</div>
                        <div className="text-[12px] text-[#686661] truncate">From {p.createdBy} · {p.terms.feePct}% fee · {p.terms.guaranteeDays}-day guarantee · {randCompact(estimatedFees(p.terms))} est.</div>
                      </div>
                      {policyFlags(p.terms).length > 0 && <span className="hidden sm:inline-flex items-center gap-1 text-[12px] text-[#C2410C]"><AlertTriangle size={13} /> Outside policy</span>}
                      <Pill tone={SLA_STATUS_TONE[p.status]}>{SLA_STATUS_LABEL[p.status]}</Pill>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <PipelineSnapshot trend={getSalesTrend()} title="Sales activity, last 8 weeks" link={{ to: '/leads', label: 'All leads' }} />
          <ScoutPreview limit={4} />
        </div>
        <div className="space-y-4 min-w-0">
          <SalesTeamCard me={state.userId} />
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[13px] font-semibold mb-1"><Radar size={15} className="text-[#4F46E5]" /> HR's work</div>
            <p className="text-[12.5px] text-[#686661] mb-3">Companies HR found, contacted and handed to Sales, and how many became clients.</p>
            <Link to="/reports" className="text-[12.5px] font-semibold text-[#1D4ED8]">Open reports</Link>
          </Card>
          <Card className="p-5 text-[12.5px] text-[#686661]">
            <b className="text-[#3D3B37]">Candidates stay with Recruitment.</b> CVs, jobs, matches and interviews are only open to recruiters.
          </Card>
        </div>
      </div>
    </div>
  )
}
