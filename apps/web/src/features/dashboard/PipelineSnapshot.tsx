import { Link } from 'react-router'
import type { PipelineStage } from '@shared/types'
import { Card, CardHeader } from '../../components/ui'

export function PipelineSnapshot({ stages }: { stages: PipelineStage[] }) {
  const max = Math.max(...stages.map((s) => s.count))
  return (
    <Card>
      <CardHeader title="Pipeline this month" action={<Link to="/matches" className="text-[12px] text-[#1D4ED8] font-medium">Open board</Link>} />
      <div className="px-5 pb-5 grid grid-cols-5 gap-2 md:gap-3 items-end">
        {stages.map((s) => (
          <Link key={s.id} to="/matches" className="group flex flex-col items-center gap-2">
            <span className="text-[18px] md:text-[20px] font-bold tabular-nums">{s.count}</span>
            <div className="w-full h-24 rounded-lg bg-[#F5F3EF] flex items-end overflow-hidden">
              <div className="w-full rounded-lg transition-opacity group-hover:opacity-80"
                style={{ height: `${Math.max(8, (s.count / max) * 100)}%`, background: s.color }} />
            </div>
            <span className="text-[11px] md:text-[11.5px] text-[#686661] text-center leading-tight">{s.label}</span>
          </Link>
        ))}
      </div>
    </Card>
  )
}
