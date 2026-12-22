import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarX, Star, Video } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { RECOMMENDATIONS, averageScore, dayLabel, interviewParts, moveBlock, stageLabel } from '@shared/recruitment'
import type { Interview, Recommendation } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'
import { TextArea } from '../../components/TextArea'
import { MODE_ICON } from './modeIcon'

export function InterviewDetailPage() {
  const { id } = useParams()
  const { state } = useRecruitment()
  const iv = state.interviews.find((i) => i.id === id)
  if (!iv) return <div className="max-w-375 mx-auto"><PageHeader title="Interview not found" back={{ to: '/interviews', label: 'Interviews' }} /></div>
  return <Detail key={iv.id} iv={iv} />
}

function Detail({ iv }: { iv: Interview }) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const { candidate, job } = interviewParts(state, iv)
  const app = state.applications.find((a) => a.id === iv.applicationId)
  const Icon = MODE_ICON[iv.mode]
  const [scores, setScores] = useState(iv.scorecard)
  const [notes, setNotes] = useState(iv.notes)
  const [rec, setRec] = useState<Recommendation | undefined>(iv.recommendation)
  const scoredAll = scores.every((s) => s.score > 0)
  const canScore = iv.status !== 'Cancelled'
  const avg = averageScore(scores)

  function save() {
    if (!rec) return
    dispatch({ type: 'saveScorecard', interviewId: iv.id, scorecard: scores, notes, recommendation: rec })
    const block = rec === 'Advance' ? moveBlock(state, iv.applicationId, 'submitted') : null
    if (block) toast(`Scorecard saved. ${block}`, 'warn')
    else toast(rec === 'Advance' ? `Scorecard saved. ${candidate.name} moved to With client.` : 'Scorecard saved')
  }

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader back={{ to: '/interviews', label: 'Interviews' }}
        title={<span className="flex items-center gap-3"><Avatar initials={candidate.initials} color={candidate.color} size={40} />{candidate.name}</span>}
        subtitle={<>{job.title} · {job.client}</>}
        actions={iv.status === 'Scheduled' ? <>
          {iv.mode === 'Teams' && <Button variant="primary" onClick={() => toast('Opening Microsoft Teams')}><Video size={15} /> Join on Teams</Button>}
          <Button onClick={() => { dispatch({ type: 'cancelInterview', interviewId: iv.id }); toast('Interview cancelled. Everyone was told.') }}><CalendarX size={15} /> Cancel</Button>
        </> : undefined} />

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        <Card className="p-5 space-y-3 text-[13px]">
          <div className="flex items-center gap-2">
            <Pill tone={iv.status === 'Completed' ? 'green' : iv.status === 'Cancelled' ? 'neutral' : 'blue'}>{iv.status}</Pill>
            {app && <Pill tone="lavender">{stageLabel(app.stage)}</Pill>}
          </div>
          <Info label="When">{dayLabel(iv.date)} · {iv.start}–{iv.end}{iv.date === TODAY && ' (today)'}</Info>
          <Info label="Where"><span className="inline-flex items-center gap-1.5"><Icon size={14} />{iv.where}</span></Info>
          <Info label="Interviewers">{iv.interviewers.join(', ')}</Info>
          <div className="pt-1 flex flex-col gap-1.5 text-[12.5px]">
            <Link className="text-[#1D4ED8] font-medium" to={`/candidates/${candidate.id}`}>Open {candidate.name.split(' ')[0]}'s profile</Link>
            <Link className="text-[#1D4ED8] font-medium" to={`/jobs/${job.id}`}>Open {job.code}</Link>
          </div>
        </Card>

        <Card>
          <CardHeader title="Scorecard" action={avg !== null && <span className="text-[13px] font-semibold">{avg} / 5</span>} />
          <div className="px-5 pb-5 space-y-4">
            {!canScore && <p className="text-[13px] text-[#686661]">This interview was cancelled.</p>}
            {canScore && <>
              <ul className="space-y-2.5">
                {scores.map((s, i) => (
                  <li key={s.criterion} className="flex items-center gap-3">
                    <span className="flex-1 text-[13px]">{s.criterion}</span>
                    <div className="flex gap-0.5" role="radiogroup" aria-label={s.criterion}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" role="radio" aria-checked={s.score === n} aria-label={`${n} of 5`}
                          onClick={() => setScores(scores.map((x, j) => (j === i ? { ...x, score: n } : x)))}
                          className="p-1">
                          <Star size={18} className={n <= s.score ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#D6D3CD]'} />
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <div>
                <label htmlFor="iv-notes" className="text-[12px] font-medium text-[#3D3B37]">Notes</label>
                <TextArea id="iv-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What stood out, any concerns, notice period…" className="mt-1.5" />
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#3D3B37] mb-1.5">Recommendation</div>
                <div className="flex gap-1.5">
                  {RECOMMENDATIONS.map((r) => (
                    <button key={r} type="button" onClick={() => setRec(r)} aria-pressed={rec === r}
                      className={`h-9 px-4 rounded-lg text-[13px] ${rec === r ? 'bg-[#141413] text-white font-semibold' : 'border border-[#E3E0DA] text-[#57554F]'}`}>{r}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end gap-3">
                {!scoredAll && <span className="text-[12px] text-[#6B6862]">Score every line to save</span>}
                <Button variant="primary" onClick={save} disabled={!scoredAll || !rec}>Save scorecard</Button>
              </div>
            </>}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return <div><div className="text-[12px] text-[#6B6862]">{label}</div><div className="mt-0.5">{children}</div></div>
}
