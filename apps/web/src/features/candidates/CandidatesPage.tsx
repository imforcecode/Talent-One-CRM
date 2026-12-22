import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { Plus } from 'lucide-react'
import { CANDIDATE_STATUSES, STATUS_TONE, filterCandidates } from '@shared/recruitment'
import type { CandidateStatus } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput } from '../../components/form'
import { Avatar, Button, Card, Pill } from '../../components/ui'
import { useListParam, useRememberList } from '../../lib/listParams'
import { AddCandidateDialog } from './AddCandidateDialog'

const FILTERS = ['All', ...CANDIDATE_STATUSES] as const

export function CandidatesPage() {
  const { state } = useRecruitment()
  const navigate = useNavigate()
  const [query, setQuery] = useListParam<string>('q', '')
  const [status, setStatus] = useListParam<CandidateStatus | 'All'>('status', 'All', FILTERS)
  useRememberList()
  const user = useUser()
  const canAdd = can(user.role, 'candidates.add')
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(() => canAdd && params.get('add') === '1')
  const stopAdding = () => { setAdding(false); if (params.has('add')) setParams((p) => { p.delete('add'); return p }, { replace: true }) }

  const list = useMemo(() => filterCandidates(state.candidates, { query, status }), [state.candidates, query, status])
  const open = (id: string) => navigate(`/candidates/${id}`)

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader
        title="Candidates"
        subtitle={`${state.candidates.length} people in your talent pool`}
        actions={canAdd ? <Button variant="primary" onClick={() => setAdding(true)}><Plus size={15} /> Add candidate</Button> : undefined}
      />

      <div className="flex flex-col lg:flex-row gap-3 lg:items-center mb-4">
        <div className="lg:w-96"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, skill, place or email" /></div>
        <Chips options={FILTERS} value={status} onChange={setStatus} />
      </div>

      <Card>
        {list.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-[#686661]">No candidates match. Try fewer words or another status.</p>
        ) : (
          <>
            <table className="hidden md:table w-full text-[13px]">
              <thead>
                <tr className="text-left text-[12px] text-[#6B6862] border-b border-[#ECEAE6]">
                  <th className="font-medium px-5 py-2.5">Candidate</th>
                  <th className="font-medium">Location</th>
                  <th className="font-medium">Skills</th>
                  <th className="font-medium">Status</th>
                  <th className="font-medium">Notice</th>
                  <th className="font-medium pr-5">Updated</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} onClick={() => open(c.id)} className="border-b border-[#F3F1ED] last:border-0 hover:bg-[#FBFAF8] cursor-pointer">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={c.initials} color={c.color} />
                        <div>
                          <a href={`/candidates/${c.id}`} onClick={(e) => { e.preventDefault(); open(c.id) }} className="font-semibold hover:underline">{c.name}</a>
                          <div className="text-[12px] text-[#6B6862]">{c.headline}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-[#57554F] pr-3">{c.location}</td>
                    <td className="pr-3">
                      <div className="flex flex-wrap gap-1 max-w-80">
                        {c.skills.slice(0, 3).map((s) => <Pill key={s}>{s}</Pill>)}
                        {c.skills.length > 3 && <span className="text-[12px] text-[#6B6862] self-center">+{c.skills.length - 3}</span>}
                      </div>
                    </td>
                    <td><Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill></td>
                    <td className="text-[#57554F]">{c.notice}</td>
                    <td className="text-[#6B6862] pr-5 whitespace-nowrap">{c.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="md:hidden divide-y divide-[#F3F1ED]">
              {list.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => open(c.id)} className="w-full text-left flex items-center gap-3 px-4 py-3">
                    <Avatar initials={c.initials} color={c.color} size={38} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-semibold">{c.name}</div>
                      <div className="text-[12px] text-[#6B6862] truncate">{[c.headline, c.location].filter(Boolean).join(' · ')}</div>
                    </div>
                    <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      {adding && canAdd && <AddCandidateDialog onClose={stopAdding} onAdded={(id) => navigate(`/candidates/${id}`)} />}
    </div>
  )
}
