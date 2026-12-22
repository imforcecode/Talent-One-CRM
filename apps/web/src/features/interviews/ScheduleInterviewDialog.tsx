import { useState } from 'react'
import { TODAY } from '@shared/comms-data'
import { INTERVIEW_MODES, bookableApplications, clashesAt, dayLabel, firstFreeStart } from '@shared/recruitment'
import type { InterviewMode } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { ClashNotice } from '../../components/ClashNotice'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { newId } from '../../lib/id'

const STARTS = ['10:00', '09:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '08:00']

export function ScheduleInterviewDialog({ applicationId, onClose, onBooked }: {
  applicationId?: string
  onClose: () => void
  onBooked?: (id: string) => void
}) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const options = bookableApplications(state)
  const [appId, setAppId] = useState(applicationId ?? options[0]?.application.id ?? '')
  const [date, setDate] = useState(TODAY)
  const [start, setStart] = useState<string>(() => firstFreeStart(state, TODAY, 60, STARTS))
  const [length, setLength] = useState(60)
  const [mode, setMode] = useState<InterviewMode>('Teams')
  const [interviewers, setInterviewers] = useState('Sne Magubane')
  const picked = options.find((o) => o.application.id === appId)
  const where = mode === 'Teams' ? 'Microsoft Teams' : mode === 'Phone' ? (picked?.candidate.phone ?? 'Phone') : `${picked?.job.client ?? ''}, ${picked?.job.location ?? ''}`
  const valid = !!picked && date >= TODAY && /^\d\d:\d\d$/.test(start)

  const clashes = clashesAt(state, date, start, length)

  function book() {
    if (!valid || !picked) return
    const id = newId('iv')
    dispatch({
      type: 'scheduleInterview', id,
      interview: { applicationId: appId, date, start, length, mode, where, interviewers: interviewers.split(',').map((s) => s.trim()).filter(Boolean) },
    })
    toast(`Interview booked for ${picked.candidate.name}, ${dayLabel(date)} at ${start}. Invites sent.`)
    onClose()
    onBooked?.(id)
  }

  return (
    <Dialog title="Schedule interview" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={book} disabled={!valid}>{clashes.length ? 'Book anyway' : 'Book and send invites'}</Button></>}>
      <div className="space-y-3">
        <Field label="Candidate and job">
          <Select value={appId} onChange={(e) => setAppId(e.target.value)} className="w-full">
            {options.map(({ application, candidate, job }) => (
              <option key={application.id} value={application.id}>{candidate.name} · {job.title} ({job.client})</option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Date"><TextInput type="date" value={date} min={TODAY} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Start"><TextInput type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Length">
            <Select value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full">
              {[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
            </Select>
          </Field>
        </div>
        <ClashNotice clashes={clashes} />
        <Field label="How">
          <div className="flex gap-1.5">
            {INTERVIEW_MODES.map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={m === mode}
                className={`h-9 px-3 rounded-lg text-[13px] ${m === mode ? 'bg-[#141413] text-white font-semibold' : 'border border-[#E3E0DA] text-[#57554F]'}`}>{m}</button>
            ))}
          </div>
        </Field>
        <p className="text-[12px] text-[#686661]">Where: {where}</p>
        <Field label="Interviewers (comma separated)"><TextInput value={interviewers} onChange={(e) => setInterviewers(e.target.value)} /></Field>
        <p className="text-[12px] text-[#6B6862]">The candidate and interviewers get a calendar invite{mode === 'Teams' ? ' with a Teams link' : ''}. The candidate moves to Interview on the board.</p>
      </div>
    </Dialog>
  )
}
