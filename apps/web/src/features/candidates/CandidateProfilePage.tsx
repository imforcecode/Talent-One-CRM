import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check, FileText, Mail, MapPin, Pencil, Phone, Plus, ShieldAlert, Sparkles, X } from 'lucide-react'
import {
  CANDIDATE_STATUSES, NO_CV, STATUS_TONE, applicationsForCandidate, hasConsent, requirementChecks, stageColor, stageLabel,
} from '@shared/recruitment'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import type { CandidateStatus } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useDial } from '../../calls/useDial'
import { useToast } from '../../components/Toast'
import { BackLink, PageHeader } from '../../components/PageHeader'
import { Dialog } from '../../components/Dialog'
import { Select } from '../../components/form'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'
import { CvPicker } from './CandidateFields'
import { EditCandidateDialog } from './EditCandidateDialog'

export function CandidateProfilePage() {
  const { id } = useParams()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const dial = useDial()
  const candidate = state.candidates.find((c) => c.id === id)
  const apps = candidate ? applicationsForCandidate(state, candidate.id) : []
  const [fitJobId, setFitJobId] = useState<string | undefined>(apps[0]?.job.id)
  const [picking, setPicking] = useState(false)
  const [editing, setEditing] = useState(false)
  const [consenting, setConsenting] = useState(false)
  const role = useUser().role
  const canEdit = can(role, 'candidates.add')

  if (!candidate) {
    return (
      <div className="max-w-375 mx-auto">
        <PageHeader title="Candidate not found" back={{ to: '/candidates', label: 'Candidates' }} />
        <p className="text-[13px] text-[#686661]">This candidate may have been removed.</p>
      </div>
    )
  }

  const fitJob = state.jobs.find((j) => j.id === (fitJobId ?? apps[0]?.job.id)) ?? state.jobs[0]!
  const checks = requirementChecks(candidate, fitJob)
  const fit = candidate.fit[fitJob.id]
  const consented = hasConsent(candidate)
  const otherJobs = state.jobs.filter((j) => j.status === 'Open' && !apps.some((a) => a.job.id === j.id))

  function addToJob(jobId: string) {
    const job = state.jobs.find((j) => j.id === jobId)!
    dispatch({ type: 'addToJob', candidateId: candidate!.id, jobId })
    toast(`${candidate!.name} added to ${job.code} · ${job.title}`)
    setFitJobId(jobId)
    setPicking(false)
  }

  return (
    <div className="max-w-375 mx-auto">
      <BackLink to="/candidates" label="Candidates" />
      <div className="flex flex-col lg:flex-row lg:items-start gap-4 mb-5">
        <Avatar initials={candidate.initials} color={candidate.color} size={56} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] md:text-[24px] font-bold tracking-tight">{candidate.name}</h1>
            <Pill tone={STATUS_TONE[candidate.status]}>{candidate.status}</Pill>
            <Pill tone={consented ? 'green' : 'amber'}>
              {!consented ? candidate.consentUntil : `POPIA consent · valid to ${candidate.consentUntil}`}
            </Pill>
          </div>
          <div className="text-[13px] text-[#686661] mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span>{candidate.headline}</span>
            {candidate.location && <span className="inline-flex items-center gap-1"><MapPin size={13} />{candidate.location}</span>}
            <span>Notice: {candidate.notice}</span>
            <span>Expected: {candidate.expectedSalary}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && <Button onClick={() => setEditing(true)}><Pencil size={15} /> Edit</Button>}
          <Link to={`/inbox?compose=new&to=${encodeURIComponent(candidate.email)}`}><Button><Mail size={15} /> Email</Button></Link>
          {candidate.phone && <Button onClick={() => void dial(candidate.phone, candidate.name)}><Phone size={15} /> Call</Button>}
          <Button variant="primary" onClick={() => setPicking(true)} disabled={otherJobs.length === 0}><Plus size={15} /> Add to job</Button>
        </div>
      </div>

      {!consented && (
        <div role="note" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] px-4 py-2.5 text-[13px]">
          <ShieldAlert size={16} className="shrink-0" />
          <span className="flex-1 min-w-52">Waiting for POPIA consent. {candidate.name.split(' ')[0]} can be screened and interviewed, but not sent to a client.</span>
          {canEdit && <Button onClick={() => setConsenting(true)}>Record consent</Button>}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader
              icon={<Sparkles size={16} className="text-[#4F46E5]" />}
              title={`Fit for ${fitJob.code} · ${fitJob.title}, ${fitJob.client}`}
              action={fit !== undefined ? <span className="text-[22px] font-bold">{fit}%</span> : <Pill>Not scored yet</Pill>}
            />
            <div className="px-5">
              <Select value={fitJob.id} onChange={(e) => setFitJobId(e.target.value)} aria-label="Job to compare">
                {state.jobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}
              </Select>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 p-5">
              {checks.map(({ requirement: r, met }) => (
                <div key={r.label} className="flex gap-2.5">
                  <span className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center shrink-0 ${met ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                    {met ? <Check size={12} /> : <X size={12} />}
                  </span>
                  <div>
                    <div className="text-[13px] font-medium">{r.label} <span className="text-[11px] text-[#6B6862] font-normal">· {r.kind}</span></div>
                    <div className="text-[12px] text-[#6B6862]">{met ? 'Found in CV' : 'Not found in CV, ask in screening'}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Work history" />
            <div className="px-5 pb-5">
              {candidate.history.length === 0 && <p className="text-[13px] text-[#686661]">No work history yet.</p>}
              {candidate.history.map((h, i) => (
                <div key={h.role + h.period} className={`flex gap-3 ${i ? 'mt-4' : ''}`}>
                  <div className="flex flex-col items-center">
                    <span className={`w-2.5 h-2.5 rounded-full mt-1.5 ${i ? 'bg-[#D6D4CE]' : 'bg-[#4F46E5]'}`} />
                    {i < candidate.history.length - 1 && <span className="flex-1 w-px bg-[#ECEAE6] mt-1" />}
                  </div>
                  <div className="flex-1 pb-1">
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <div className="text-[13px] font-semibold">{h.role} <span className="font-normal text-[#686661]">· {h.employer}</span></div>
                      <div className="text-[12px] text-[#6B6862]">{h.period}</div>
                    </div>
                    <div className="text-[12.5px] text-[#57554F] mt-0.5">{h.summary}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Contact" />
            <div className="px-5 pb-5 space-y-3 text-[13px]">
              <div className="flex items-center gap-2.5"><Phone size={15} className="text-[#6B6862]" />{candidate.phone || 'No phone'}</div>
              <div className="flex items-center gap-2.5"><Mail size={15} className="text-[#6B6862]" />{candidate.email}</div>
              <div className="flex items-center gap-2.5"><FileText size={15} className="text-[#6B6862] shrink-0" /><span className="min-w-0 break-all">{candidate.cvFile}</span></div>
              {canEdit && <CvPicker label={candidate.cvFile === NO_CV ? 'Upload CV' : 'Replace CV'} onProblem={(m) => toast(m, 'warn')}
                onPick={(f) => { dispatch({ type: 'attachCv', candidateId: candidate.id, fileName: f.name, size: f.size, by: role }); toast(`${f.name} added to ${candidate.name}`) }} />}
              <label className="flex items-center gap-2.5">
                <span className="text-[#686661]">Status</span>
                <Select value={candidate.status} className="h-8! flex-1"
                  onChange={(e) => { dispatch({ type: 'setCandidateStatus', candidateId: candidate.id, status: e.target.value as CandidateStatus }); toast('Status updated') }}>
                  {CANDIDATE_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </Select>
              </label>
              <div className="flex flex-wrap gap-1.5 pt-1">{candidate.skills.map((s) => <Pill key={s}>{s}</Pill>)}</div>
            </div>
          </Card>

          <Card>
            <CardHeader title={`Applications (${apps.length})`} />
            <ul className="px-3 pb-3">
              {apps.length === 0 && <li className="px-2 pb-2 text-[13px] text-[#686661]">Not put forward for any job yet.</li>}
              {apps.map(({ application: a, job }) => (
                <li key={a.id}>
                  <Link to={`/jobs/${job.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-[#FBFAF8]">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: stageColor(a.stage) }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium truncate">{job.title} · {job.client}</div>
                      <div className="text-[12px] text-[#6B6862]">{stageLabel(a.stage)} · {a.next}</div>
                    </div>
                    {candidate.fit[job.id] !== undefined && <span className="text-[12px] font-semibold">{candidate.fit[job.id]}%</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Activity" />
            <ul className="px-5 pb-4">
              {candidate.activity.map((a) => (
                <li key={a.id} className="py-2 border-b border-[#F3F1ED] last:border-0">
                  <div className="text-[12.5px]">{a.text}</div>
                  <div className="text-[12px] text-[#6B6862]">{a.when}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {editing && <EditCandidateDialog candidate={candidate} onClose={() => setEditing(false)} />}
      {consenting && (
        <Dialog title={`Record consent for ${candidate.name}`} onClose={() => setConsenting(false)}
          footer={<><Button onClick={() => setConsenting(false)}>Cancel</Button><Button variant="primary" onClick={() => {
            dispatch({ type: 'recordConsent', candidateId: candidate.id, by: role })
            toast('Consent recorded. They can now go to clients.')
            setConsenting(false)
          }}>They agreed</Button></>}>
          <p className="text-[13.5px] text-[#3D3B37]">Only do this if {candidate.name} has agreed in writing that Talent One may share their details with clients. It is kept for 12 months and shown in their activity.</p>
        </Dialog>
      )}
      {picking && (
        <Dialog title={`Add ${candidate.name} to a job`} onClose={() => setPicking(false)}>
          <ul className="space-y-1.5">
            {otherJobs.map((j) => (
              <li key={j.id}>
                <button type="button" onClick={() => addToJob(j.id)}
                  className="w-full text-left flex items-center gap-3 rounded-xl border border-[#ECEAE6] px-3 py-2.5 hover:bg-[#FBFAF8]">
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold">{j.code} · {j.title}</div>
                    <div className="text-[12px] text-[#6B6862]">{j.client} · {j.location}</div>
                  </div>
                  {candidate.fit[j.id] !== undefined && <Pill tone="blue">{candidate.fit[j.id]}% fit</Pill>}
                </button>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  )
}
