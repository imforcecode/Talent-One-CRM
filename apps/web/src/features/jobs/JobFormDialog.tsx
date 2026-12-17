import { useState } from 'react'
import { JOB_STATUSES, emptyJob, jobProblem, jobToInput, parseRequirements, requirementsText, type JobInput } from '@shared/jobs'
import type { Job, JobStatus } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { TextArea } from '../../components/TextArea'
import { Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

/** Create a job post, or edit one when `job` is given. */
export function JobFormDialog({ job, onClose, onSaved }: { job?: Job; onClose: () => void; onSaved?: (id: string) => void }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [f, setF] = useState<JobInput>(job ? jobToInput(job) : emptyJob())
  const [reqs, setReqs] = useState(requirementsText(f.requirements))
  const [tried, setTried] = useState(false)
  const input: JobInput = { ...f, requirements: parseRequirements(reqs) }
  const problem = jobProblem(input)
  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => setF({ ...f, [k]: v })

  function save() {
    setTried(true)
    if (problem) return
    const id = job?.id ?? newId('job')
    dispatch({ type: 'saveJob', id, job: input, by: user.role, byName: user.name, at: nowStamp() })
    toast(job ? 'Job post updated' : `${input.title.trim()} posted`)
    onClose()
    onSaved?.(id)
  }

  return (
    <Dialog title={job ? `Edit ${job.code}` : 'New job post'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{job ? 'Save changes' : 'Post job'}</Button></>}>
      <div className="space-y-3">
        <Field label="Job title"><TextInput maxLength={LIMITS.title} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Millwright" autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Client"><TextInput value={f.client} onChange={(e) => set('client', e.target.value)} placeholder="Who it's for" /></Field>
          <Field label="Location"><TextInput value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Pietermaritzburg" /></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Salary"><TextInput maxLength={LIMITS.money} value={f.salary} onChange={(e) => set('salary', e.target.value)} placeholder="e.g. R32k–R38k pm" /></Field>
          <Field label="Openings"><TextInput type="number" min={1} max={500} value={String(f.openings)} onChange={(e) => set('openings', Number(e.target.value))} /></Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => set('status', e.target.value as JobStatus)} className="w-full">{JOB_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
          </Field>
        </div>
        <Field label="About the role"><TextArea value={f.summary} onChange={(e) => set('summary', e.target.value)} rows={3} placeholder="What the person will do, shifts, start date…" /></Field>
        <Field label="Requirements, one per line">
          <TextArea value={reqs} onChange={(e) => setReqs(e.target.value)} rows={4} placeholder={'Red Seal millwright\n5 years in manufacturing\nNice to have: PLC basics'} />
        </Field>
        <p className="text-[12px] text-[#8A877F] -mt-1">Start a line with “Nice to have:” for a preferred skill. Fit scores use these lines.</p>
        <div className="grid grid-cols-2 gap-3 items-end">
          <Field label="Applications close (optional)"><TextInput type="date" value={f.closes} onChange={(e) => set('closes', e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-[13px] h-10">
            <input type="checkbox" checked={f.confidential} onChange={(e) => set('confidential', e.target.checked)} className="w-4 h-4 accent-[#141413]" />
            Hide the client's name when shared
          </label>
        </div>
        {tried && problem && <p role="alert" className="text-[12.5px] text-[#B91C1C]">{problem}</p>}
      </div>
    </Dialog>
  )
}
