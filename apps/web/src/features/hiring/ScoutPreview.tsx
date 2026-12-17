import { Link } from 'react-router'
import { Flame, Radar } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { filterSignals, foundAgo } from '@shared/scout'
import { useRecruitment } from '../../state/recruitment'
import { Card, CardHeader } from '../../components/ui'
import { CompanyTile } from '../sales/bits'
import type { ReactNode } from 'react'

const NOW = `${TODAY}T${new Date().toTimeString().slice(0, 5)}`

/** The newest companies found hiring, for dashboards and Smart Helpers. */
export function ScoutPreview({ limit = 5, toggle }: { limit?: number; toggle?: ReactNode }) {
  const { state } = useRecruitment()
  const on = state.helpersOn['job-scout']
  const list = filterSignals(state.signals, 'New').slice(0, limit)
  return (
    <Card>
      <CardHeader title="Job post scout" icon={<Radar size={15} className="text-[#4F46E5]" />}
        action={toggle ?? <Link to="/hiring" className="text-[12.5px] font-semibold text-[#4F46E5] hover:underline">All companies</Link>} />
      <div className="px-5 pb-5">
        <p className="text-[12.5px] text-[#686661] mb-3">Companies that just posted jobs online. Each one comes with who to contact and what to say.</p>
        {!on ? <p className="text-[13px] text-[#8A877F]">Turned off.</p> : list.length === 0 ? (
          <p className="text-[13px] text-[#686661] rounded-xl bg-[#FBFAF8] p-4">Nothing new. You'll be told the moment a company posts.</p>
        ) : (
          <ul className="space-y-1">
            {list.map((s) => (
              <li key={s.id}>
                <Link to={`/hiring?s=${s.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 -mx-2 hover:bg-[#FBFAF8]">
                  <CompanyTile name={s.company} size={34} />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                      <span className="truncate">{s.company}</span>
                      {s.urgent && <Flame size={12} className="text-[#EA580C] shrink-0" aria-label="Urgent" />}
                    </span>
                    <span className="block text-[12px] text-[#686661] truncate">{s.roles} · {s.city}</span>
                  </span>
                  <span className="text-right shrink-0">
                    <span className="block text-[11.5px] text-[#8A877F]">{s.source}</span>
                    <span className="block text-[11.5px] text-[#8A877F]">{foundAgo(s.foundAt, NOW)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
