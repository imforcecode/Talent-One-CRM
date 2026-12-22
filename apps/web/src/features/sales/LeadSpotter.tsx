import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Mail, Phone, Target } from 'lucide-react'
import { spotLeads } from '@shared/insights'
import { useRecruitment } from '../../state/recruitment'
import { useDial } from '../../calls/useDial'
import { SearchInput } from '../../components/form'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { CompanyTile, StagePill } from './bits'

/**
 * The Sales version of the featured helper: search new leads and the ones HR
 * and managers handed over. Phone first; when there's no number, draft an email.
 */
export function LeadSpotter({ toggle, limit = 6 }: { toggle?: ReactNode; limit?: number }) {
  const { state } = useRecruitment()
  const dial = useDial()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const enabled = state.helpersOn['lead-spotter']
  const hits = spotLeads(state.leads.filter((l) => l.ownerId === state.userId), q).slice(0, limit)

  return (
    <Card>
      <CardHeader title="Lead spotter" icon={<Target size={15} className="text-[#4F46E5]" />} action={toggle} />
      <div className="px-5 pb-5">
        <p className="text-[12.5px] text-[#686661] mb-3">Search your leads and handoffs from HR and managers. It shows the phone number first, and drafts an email when there is none.</p>
        {!enabled ? <p className="text-[13px] text-[#6B6862]">Turned off.</p> : <>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. logistics, Naledi, Durban" aria-label="Search leads" />
          {hits.length === 0 ? (
            <p className="text-[13px] text-[#686661] rounded-xl bg-[#FBFAF8] p-4 mt-3">No open leads match.</p>
          ) : (
            <ul className="mt-3 grid md:grid-cols-2 gap-2.5">
              {hits.map((l) => (
                <li key={l.id} className="rounded-xl border border-[#ECEAE6] p-3 flex flex-col gap-2">
                  <div className="flex items-start gap-2.5">
                    <CompanyTile name={l.company} size={34} />
                    <div className="flex-1 min-w-0">
                      <Link to={`/leads/${l.id}`} className="text-[13px] font-semibold hover:underline">{l.company}</Link>
                      <div className="text-[12px] text-[#686661] truncate">{l.contact.name} · {l.sector}</div>
                    </div>
                    <StagePill stage={l.stage} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Pill tone={l.handedOverBy ? 'blue' : 'neutral'}>{l.handedOverBy ? `From ${l.handedOverBy}` : l.source}</Pill>
                    <span className="text-[12px] text-[#686661]">{l.roles}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {l.reach === 'call'
                      ? <span className="text-[12.5px] font-medium tabular-nums">{l.contact.phone}</span>
                      : <span className="text-[12px] text-[#B45309]">No phone number yet</span>}
                    {l.reach === 'call'
                      ? <Button className="h-8" onClick={() => dial(l.contact.phone, `${l.contact.name} · ${l.company}`)}><Phone size={14} /> Call</Button>
                      : <Button className="h-8" onClick={() => navigate(`/inbox?compose=new&to=${encodeURIComponent(l.contact.email)}`)}><Mail size={14} /> Draft email</Button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>}
      </div>
    </Card>
  )
}
