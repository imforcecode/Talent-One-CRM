import { useMemo } from 'react'
import { Link } from 'react-router'
import { TODAY } from '@shared/comms-data'
import { HEALTH_TONE, clientJobs, randCompact } from '@shared/sales'
import { rand } from '@shared/insights'
import { searchItems } from '@shared/text-match'
import { useListParam, useRememberList } from '../../lib/listParams'
import { addDays, dayLabel } from '@shared/recruitment'
import type { ClientHealth } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput } from '../../components/form'
import { Card, Pill } from '../../components/ui'
import { CompanyTile, OwnerAvatar } from './bits'

const FILTERS = ['All', 'Mine', 'Renewing soon', 'At risk'] as const
type Filter = (typeof FILTERS)[number]

export function ClientsPage() {
  const { state } = useRecruitment()
  const [filter, setFilter] = useListParam<Filter>('show', 'All', FILTERS)
  const [query, setQuery] = useListParam<string>('q', '')
  useRememberList()
  const soon = addDays(TODAY, 60)

  const list = useMemo(() => {
    const shown = state.clients
      .filter((c) => filter === 'All' || (filter === 'Mine' && c.ownerId === state.userId) || (filter === 'Renewing soon' && c.renewal <= soon) || (filter === 'At risk' && c.health !== 'Healthy'))
    return searchItems(shown, query, (c) => [c.company, c.sector, c.city, ...c.contacts.map((p) => p.name)])
      .sort((a, b) => b.revenueYtd - a.revenueYtd)
  }, [state.clients, filter, query, soon, state.userId])

  const revenue = state.clients.reduce((n, c) => n + c.revenueYtd, 0)
  const renewing = state.clients.filter((c) => c.renewal <= soon).length

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Clients" subtitle={`${state.clients.length} clients · ${randCompact(revenue)} invoiced this year · ${renewing} renewing in the next 60 days`} />
      <div className="flex flex-col md:flex-row gap-3 md:items-center mb-4">
        <Chips options={FILTERS} value={filter} onChange={setFilter} />
        <div className="md:ml-auto md:w-72"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Company, contact, sector…" aria-label="Search clients" /></div>
      </div>
      {list.length === 0 ? <Card className="p-10 text-center text-[13px] text-[#686661]">No clients match.</Card> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((c) => {
            const jobs = clientJobs(state, c).filter((j) => j.status === 'Open').length
            return (
              <Link key={c.id} to={`/clients/${c.id}`} className="block">
                <Card className="p-5 h-full hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3">
                    <CompanyTile name={c.company} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-semibold">{c.company}</div>
                      <div className="text-[12px] text-[#6B6862]">{c.sector} · {c.city}</div>
                    </div>
                    <OwnerAvatar ownerId={c.ownerId} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <Mini label="This year" value={randCompact(c.revenueYtd)} />
                    <Mini label="Placements" value={String(c.placementsYtd)} />
                    <Mini label="Open jobs" value={String(jobs)} />
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-4 text-[12px]">
                    <Pill tone={HEALTH_TONE[c.health as ClientHealth]}>{c.health}</Pill>
                    <span className={c.renewal <= soon ? 'text-[#B45309] font-medium' : 'text-[#6B6862]'}>Renews {dayLabel(c.renewal)} {c.renewal.slice(0, 4)}</span>
                  </div>
                  {c.requestedRoles.length > 0 && <div className="mt-3 text-[12px] text-[#57554F]">Asked for: {c.requestedRoles.join('; ')}</div>}
                  <span className="sr-only">{rand(c.revenueYtd)}</span>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#FBFAF8] border border-[#F0EEEA] px-3 py-2">
      <div className="text-[12px] text-[#6B6862]">{label}</div>
      <div className="text-[14px] font-bold tabular-nums">{value}</div>
    </div>
  )
}
