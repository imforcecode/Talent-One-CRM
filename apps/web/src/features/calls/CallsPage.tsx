import { useState } from 'react'
import { Link } from 'react-router'
import { Grid3x3, Mic, Plus } from 'lucide-react'
import { Dialler } from '../../components/Dialler'
import { TODAY } from '@shared/comms-data'
import { durationLabel, relativeDay } from '@shared/recruitment'
import type { CallRecord } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips } from '../../components/form'
import { Button, Card, Pill } from '../../components/ui'
import { LogCallDialog } from './LogCallDialog'
import { useListParam, useRememberList } from '../../lib/listParams'
import { DIRECTION_ICON } from './icons'

const FILTERS = ['All', 'Recorded', 'Missed'] as const

export function CallsPage() {
  const { state } = useRecruitment()
  const [filter, setFilter] = useListParam<(typeof FILTERS)[number]>('show', 'All', FILTERS)
  useRememberList()
  const [logging, setLogging] = useState(false)
  const [dialling, setDialling] = useState(false)
  const list = state.calls
    .filter((c) => filter === 'All' || (filter === 'Recorded' ? c.recorded : c.direction === 'Missed'))
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
  const recorded = state.calls.filter((c) => c.recorded).length

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Calls" subtitle={`Calls open in their own window and are recorded to CRM storage · ${recorded} recorded`}
        actions={<>
          <Button onClick={() => setLogging(true)}><Plus size={15} /> Log a call</Button>
          <Button variant="primary" onClick={() => setDialling(true)}><Grid3x3 size={15} /> Dial a number</Button>
        </>} />
      {dialling && <div className="fixed z-50 inset-x-3 top-20 flex justify-center sm:inset-x-auto sm:right-6"><Dialler onClose={() => setDialling(false)} /></div>}
      <div className="mb-3"><Chips options={FILTERS} value={filter} onChange={setFilter} /></div>
      <Card>
        {list.length === 0 ? <p className="p-10 text-center text-[13px] text-[#686661]">No calls here.</p> : (
          <ul className="divide-y divide-[#F3F1ED]">{list.map((c) => <Row key={c.id} call={c} />)}</ul>
        )}
      </Card>
      {logging && <LogCallDialog onClose={() => setLogging(false)} />}
    </div>
  )
}

function Row({ call: c }: { call: CallRecord }) {
  const Icon = DIRECTION_ICON[c.direction]
  const missed = c.direction === 'Missed'
  return (
    <li>
      <Link to={`/calls/${c.id}`} className="flex items-center gap-3 px-4 md:px-5 py-3 hover:bg-[#FBFAF8]">
        <span className={`w-9 h-9 grid place-items-center rounded-full shrink-0 ${missed ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#EAF8F2] text-[#0F766E]'}`}><Icon size={16} /></span>
        <div className="flex-1 min-w-0">
          <div className={`text-[13.5px] font-semibold truncate ${missed ? 'text-[#B91C1C]' : ''}`}>{c.contact}</div>
          <div className="text-[12px] text-[#686661] truncate">{c.summary ?? c.notes ?? ''}</div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className="text-[12px] text-[#6B6862] whitespace-nowrap">{relativeDay(c.date, TODAY)} · {c.time}</span>
          <div className="flex items-center gap-1.5">
            {c.recorded && <Pill tone="blue"><Mic size={10} className="mr-0.5" />Recorded</Pill>}
            <span className="text-[12px] text-[#686661]">{durationLabel(c.duration)}</span>
          </div>
        </div>
      </Link>
    </li>
  )
}
