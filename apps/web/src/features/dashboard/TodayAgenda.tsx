import { Briefcase, Phone, Users, Video, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import type { AgendaItem, AgendaKind } from '@shared/types'
import { Card, CardHeader, Pill } from '../../components/ui'

const ICONS: Record<AgendaKind, LucideIcon> = { call: Phone, interview: Video, review: Briefcase, client: Users }

export function TodayAgenda({ items }: { items: AgendaItem[] }) {
  return (
    <Card>
      <CardHeader title="Today" action={<Link to="/calendar" className="text-[12px] text-[#1D4ED8] font-medium">Open calendar</Link>} />
      {items.length === 0 && <p className="px-5 pb-5 text-[13px] text-[#686661]">Nothing in your calendar today.</p>}
      <ul className="px-3 pb-3 space-y-0.5">
        {items.map((a) => {
          const Icon = ICONS[a.kind]
          return (
            <li key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-[#FBFAF8]">
              <div className="w-11 text-[12px] font-semibold text-[#3D3B37] tabular-nums">{a.time}</div>
              <span className="w-8 h-8 rounded-lg bg-[#F5F3EF] grid place-items-center text-[#57554F] shrink-0"><Icon size={16} /></span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold truncate">{a.title}</div>
                <div className="text-[12px] text-[#6B6862] truncate">{a.with}{a.where ? ` · ${a.where}` : ''}</div>
              </div>
              {a.status && <Pill tone={a.status.tone}>{a.status.label}</Pill>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
