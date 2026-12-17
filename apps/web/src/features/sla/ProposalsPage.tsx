import { useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle } from 'lucide-react'
import { can } from '@shared/permissions'
import { randCompact } from '@shared/sales'
import { SLA_STATUS_LABEL, SLA_STATUS_TONE, SLA_VIEWS, approvalBlock, estimatedFees, filterProposals, policyFlags, type SlaView } from '@shared/sla'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips } from '../../components/form'
import { Card, Pill } from '../../components/ui'
import { CompanyTile } from '../sales/bits'

/** Every SLA proposal. HR and managers start on the ones waiting for them. */
export function ProposalsPage() {
  const { state } = useRecruitment()
  const user = useUser()
  const approver = can(user.role, 'sla.approve')
  const [view, setView] = useState<SlaView>(approver ? 'Waiting for approval' : 'All')
  const list = filterProposals(state.proposals, view)
  const waiting = state.proposals.filter((p) => !approvalBlock(p, user.role, user.name)).length

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="SLA proposals"
        subtitle={approver ? `${waiting} waiting for you. Sales can only send terms to a client once HR or a manager approves them.` : 'Draft terms on a lead, send them for approval, then email them to the client.'} />
      <div className="mb-4"><Chips options={SLA_VIEWS} value={view} onChange={setView} /></div>
      <Card>
        {list.length === 0 && <p className="p-10 text-center text-[13px] text-[#686661]">Nothing here.</p>}
        <ul>
          {list.map((p) => {
            const flags = policyFlags(p.terms)
            const mine = approver && !approvalBlock(p, user.role, user.name)
            return (
              <li key={p.id} className="border-t border-[#F3F1ED] first:border-t-0">
                <Link to={`/leads/${p.leadId}`} className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-3.5 hover:bg-[#FBFAF8]">
                  <div className="flex items-center gap-3 md:w-80 min-w-0">
                    <CompanyTile name={p.company} size={36} />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold truncate">{p.company}{p.version > 1 && <span className="text-[#8A877F] font-medium"> · v{p.version}</span>}</div>
                      <div className="text-[12px] text-[#686661] truncate">From {p.createdBy} · {p.terms.headcount} hires · {p.terms.roles}</div>
                    </div>
                  </div>
                  <div className="flex-1 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px]">
                    <span><b className="tabular-nums">{p.terms.feePct}%</b> fee</span>
                    <span><b className="tabular-nums">{p.terms.guaranteeDays}</b>-day guarantee</span>
                    <span><b className="tabular-nums">{p.terms.paymentDays}</b>-day payment</span>
                    <span><b className="tabular-nums">{randCompact(estimatedFees(p.terms))}</b> est.</span>
                    {flags.length > 0 && <span className="inline-flex items-center gap-1 text-[#C2410C]"><AlertTriangle size={13} /> Needs a manager</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {mine && <Pill tone="amber">Your turn</Pill>}
                    <Pill tone={SLA_STATUS_TONE[p.status]}>{SLA_STATUS_LABEL[p.status]}</Pill>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
