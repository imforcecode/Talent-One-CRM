import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { CalendarPlus } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { averageScore, interviewParts, relativeDay, splitInterviews } from '@shared/recruitment'
import type { Interview } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips } from '../../components/form'
import { Avatar, Button, Card, Pill } from '../../components/ui'
import { ScheduleInterviewDialog } from './ScheduleInterviewDialog'
import { MODE_ICON } from './modeIcon'

const TABS = ['Upcoming', 'To score', 'Past'] as const

export function InterviewsPage() {
  const { state } = useRecruitment()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const groups = splitInterviews(state, TODAY)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Upcoming')
  const list = tab === 'Upcoming' ? groups.upcoming : tab === 'To score' ? groups.toScore : groups.past
  const scheduling = params.get('schedule') === '1'

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Interviews" subtitle={`${groups.upcoming.length} coming up · ${groups.toScore.length} waiting for a scorecard`}
        actions={<Button variant="primary" onClick={() => setParams({ schedule: '1' })}><CalendarPlus size={15} /> Schedule interview</Button>} />
      <div className="mb-3"><Chips options={TABS} value={tab} onChange={setTab} /></div>
      <Card>
        {list.length === 0 ? <p className="p-10 text-center text-[13px] text-[#686661]">No interviews here.</p> : (
          <ul className="divide-y divide-[#F3F1ED]">{list.map((iv) => <Row key={iv.id} iv={iv} />)}</ul>
        )}
      </Card>
      {scheduling && <ScheduleInterviewDialog onClose={() => setParams({})} onBooked={(id) => navigate(`/interviews/${id}`)} />}
    </div>
  )
}

function Row({ iv }: { iv: Interview }) {
  const { state } = useRecruitment()
  const { candidate, job } = interviewParts(state, iv)
  const Icon = MODE_ICON[iv.mode]
  const avg = averageScore(iv.scorecard)
  return (
    <li>
      <Link to={`/interviews/${iv.id}`} className="flex items-center gap-3 px-4 md:px-5 py-3 hover:bg-[#FBFAF8]">
        <div className="w-16 shrink-0 text-center rounded-xl bg-[#FBFAF8] border border-[#ECEAE6] py-1.5">
          <div className="text-[10.5px] text-[#8A877F]">{relativeDay(iv.date, TODAY)}</div>
          <div className="text-[14px] font-semibold">{iv.start}</div>
        </div>
        <Avatar initials={candidate.initials} color={candidate.color} size={36} />
        <div className="flex-1 min-w-0">
          <div className="text-[13.5px] font-semibold">{candidate.name}</div>
          <div className="text-[12px] text-[#686661] truncate">{job.title} · {job.client}</div>
          <div className="text-[11.5px] text-[#8A877F] flex items-center gap-1 mt-0.5"><Icon size={12} /> {iv.where}</div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {iv.status === 'Cancelled' && <Pill>Cancelled</Pill>}
          {iv.recommendation && <Pill tone={iv.recommendation === 'Advance' ? 'green' : iv.recommendation === 'Hold' ? 'amber' : 'neutral'}>{iv.recommendation}</Pill>}
          {avg !== null && <span className="text-[11.5px] text-[#686661]">{avg} / 5</span>}
          {iv.status === 'Scheduled' && iv.date < TODAY && <Pill tone="amber">Score it</Pill>}
        </div>
      </Link>
    </li>
  )
}
