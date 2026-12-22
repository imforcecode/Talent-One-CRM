import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { MapPin, Plus, Share2, Users } from 'lucide-react'
import { can } from '@shared/permissions'
import { shareSummary } from '@shared/jobs'
import { useUser } from '../../auth/session'
import { JobFormDialog } from './JobFormDialog'
import { STAGES, stageCounts } from '@shared/recruitment'
import { searchItems } from '@shared/text-match'
import { useListParam, useRememberList } from '../../lib/listParams'
import { JOB_TONE } from './jobTone'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput } from '../../components/form'
import { Button, Card, Pill } from '../../components/ui'

const FILTERS = ['All', 'Open', 'On hold', 'Filled'] as const

export function JobsPage() {
  const { state } = useRecruitment()
  const [query, setQuery] = useListParam<string>('q', '')
  const [status, setStatus] = useListParam<(typeof FILTERS)[number]>('status', 'All', FILTERS)
  useRememberList()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canManage = can(useUser().role, 'jobs.manage')
  const adding = canManage && params.get('new') === '1'

  const jobs = useMemo(() => searchItems(state.jobs.filter((j) => status === 'All' || j.status === status), query,
    (j) => [j.code, j.title, j.client, j.location]), [state.jobs, query, status])

  const open = state.jobs.filter((j) => j.status === 'Open').length

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Jobs" subtitle={`${open} open · ${state.jobs.reduce((n, j) => n + (j.status === 'Open' ? j.openings : 0), 0)} positions to fill`}
        actions={canManage ? <Button variant="primary" onClick={() => setParams((p) => { p.set('new', '1'); return p })}><Plus size={15} /> New job</Button> : undefined} />

      <div className="flex flex-col lg:flex-row gap-3 lg:items-center mb-4">
        <div className="lg:w-96"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search job, client or place" /></div>
        <Chips options={FILTERS} value={status} onChange={setStatus} />
      </div>

      {jobs.length === 0 && <Card><p className="p-10 text-center text-[13px] text-[#686661]">No jobs match.</p></Card>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {jobs.map((j) => {
          const counts = stageCounts(state, j.id)
          const total = Object.values(counts).reduce((a, b) => a + b, 0)
          return (
            <Link key={j.id} to={`/jobs/${j.id}`} className="block group">
              <Card className="p-5 h-full transition group-hover:-translate-y-px group-hover:shadow-[0_6px_18px_rgba(16,24,40,.05)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12px] text-[#6B6862] font-medium">{j.code}</div>
                    <div className="text-[16px] font-bold tracking-tight mt-0.5">{j.title}</div>
                    <div className="text-[12.5px] text-[#686661] mt-0.5 flex flex-wrap gap-x-3">
                      <span>{j.client}</span>
                      <span className="inline-flex items-center gap-1"><MapPin size={12} />{j.location}</span>
                    </div>
                  </div>
                  <Pill tone={JOB_TONE[j.status]}>{j.status}</Pill>
                </div>
                <div className="flex h-2 rounded-full overflow-hidden bg-[#F1EFEB] mt-4">
                  {total > 0 && STAGES.map((s) => counts[s.id] > 0 && (
                    <div key={s.id} style={{ width: `${(counts[s.id] / total) * 100}%`, background: s.color }} title={`${s.label}: ${counts[s.id]}`} />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px] text-[#686661]">
                  {STAGES.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />{s.label} {counts[s.id]}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#F3F1ED] text-[12px] text-[#686661]">
                  <span className="inline-flex items-center gap-1.5"><Users size={13} />{total} candidates · {j.openings} opening{j.openings === 1 ? '' : 's'}</span>
                  <span className="inline-flex items-center gap-3">
                    {(j.shares?.length ?? 0) > 0 && <span className="inline-flex items-center gap-1" title={shareSummary(j)}><Share2 size={12} />{j.shares!.length}</span>}
                    Posted {j.posted}
                  </span>
                </div>
              </Card>
            </Link>
          )
        })}
      </div>
      {adding && <JobFormDialog onClose={() => setParams((p) => { p.delete('new'); return p })} onSaved={(id) => navigate(`/jobs/${id}`)} />}
    </div>
  )
}
