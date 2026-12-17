import { useState } from 'react'
import { ScoutPreview } from '../hiring/ScoutPreview'
import { Link } from 'react-router'
import { Clock, FileText, Mail, Phone, Plus, Shield, Sparkles, Star, Target, Users, type LucideIcon } from 'lucide-react'
import { ALL_HELPERS, buildShortlist, helperLogFor, helperStat, helpersFor, type Helper } from '@shared/insights'
import { useUser } from '../../auth/session'
import { LeadSpotter } from '../sales/LeadSpotter'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Select } from '../../components/form'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'

const ICONS: Record<Helper['icon'], LucideIcon> = { file: FileText, mail: Mail, users: Users, phone: Phone, star: Star, shield: Shield, target: Target, clock: Clock }

export function HelpersPage() {
  const { state } = useRecruitment()
  const { role } = useUser()
  const helpers = helpersFor(role)
  const featured = role === 'sales' ? 'lead-spotter' : role === 'recruitment' ? 'shortlist-builder' : role === 'it_admin' ? null : 'job-scout'
  const on = helpers.filter((h) => state.helpersOn[h.id]).length

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Smart Helpers" subtitle={`${on} of ${helpers.length} on · They do the busywork, and you approve anything that leaves the CRM`} />
      <div className="grid xl:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {role === 'sales' ? <LeadSpotter toggle={<Toggle id="lead-spotter" />} /> : role === 'recruitment' ? <ShortlistBuilder /> : role === 'it_admin' ? null : <ScoutPreview toggle={<Toggle id="job-scout" />} />}
          <div className="grid md:grid-cols-2 gap-4">
            {helpers.filter((h) => h.id !== featured).map((h) => <HelperCard key={h.id} helper={h} />)}
          </div>
        </div>
        <Card>
          <CardHeader title="What they did recently" />
          <ol className="px-5 pb-5 space-y-3">
            {helperLogFor(role).map((l) => (
              <li key={l.id} className="flex gap-3">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4F46E5] shrink-0" />
                <div>
                  <div className="text-[13px]">{l.text}</div>
                  <div className="text-[11.5px] text-[#8A877F]">{l.helper} · {l.when}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}

function ShortlistBuilder() {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const open = state.jobs.filter((j) => j.status === 'Open')
  const [jobId, setJobId] = useState(open[0]?.id ?? '')
  const job = state.jobs.find((j) => j.id === jobId)
  const picks = buildShortlist(state, jobId)
  const enabled = state.helpersOn['shortlist-builder']

  function add(ids: string[]) {
    ids.forEach((candidateId) => dispatch({ type: 'addToJob', candidateId, jobId }))
    toast(`${ids.length === 1 ? '1 candidate' : `${ids.length} candidates`} added to ${job?.code} as Sourced`)
  }

  return (
    <Card>
      <CardHeader title="Shortlist builder" icon={<Sparkles size={15} className="text-[#4F46E5]" />}
        action={<Toggle id="shortlist-builder" />} />
      <div className="px-5 pb-5">
        <p className="text-[12.5px] text-[#686661] mb-3">Picks the best people in your talent pool for a job and says why each one fits.</p>
        {!enabled ? <p className="text-[13px] text-[#8A877F]">Turned off.</p> : <>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center mb-3">
            <Select value={jobId} onChange={(e) => setJobId(e.target.value)} aria-label="Job" className="sm:w-96">
              {open.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title} ({j.client})</option>)}
            </Select>
            {picks.length > 1 && <Button variant="primary" onClick={() => add(picks.map((p) => p.candidate.id))}><Plus size={15} /> Add all {picks.length}</Button>}
          </div>
          {picks.length === 0 ? (
            <p className="text-[13px] text-[#686661] rounded-xl bg-[#FBFAF8] p-4">Everyone who fits is already on this job. <Link className="text-[#1D4ED8]" to={`/matches?job=${jobId}`}>Open the board</Link></p>
          ) : (
            <ul className="divide-y divide-[#F3F1ED] rounded-xl border border-[#ECEAE6]">
              {picks.map((p) => (
                <li key={p.candidate.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Avatar initials={p.candidate.initials} color={p.candidate.color} size={36} />
                  <div className="flex-1 min-w-0">
                    <Link to={`/candidates/${p.candidate.id}`} className="text-[13px] font-semibold hover:underline">{p.candidate.name}</Link>
                    <div className="text-[12px] text-[#686661] truncate">{p.why}</div>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{p.fit}%</span>
                  <Button className="h-8" onClick={() => add([p.candidate.id])}><Plus size={14} /> Add</Button>
                </li>
              ))}
            </ul>
          )}
        </>}
      </div>
    </Card>
  )
}

function HelperCard({ helper: h }: { helper: Helper }) {
  const { state } = useRecruitment()
  const Icon = ICONS[h.icon]
  const on = state.helpersOn[h.id]
  return (
    <Card className={`p-5 flex flex-col gap-3 ${on ? '' : 'opacity-70'}`}>
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] grid place-items-center shrink-0"><Icon size={17} /></span>
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-semibold">{h.name}</div>
          <div className="text-[11.5px] text-[#8A877F]">Last run {h.lastRun}</div>
        </div>
        <Toggle id={h.id} />
      </div>
      <p className="text-[12.5px] text-[#57554F] leading-relaxed">{h.description}</p>
      <div className="mt-auto flex items-center justify-between gap-2">
        {on ? <Pill tone="blue">{helperStat(state, h.id)}</Pill> : <Pill>Off</Pill>}
        {h.path && <Link to={h.path} className="text-[12.5px] font-medium text-[#1D4ED8]">Open</Link>}
      </div>
    </Card>
  )
}

export function Toggle({ id }: { id: Helper['id'] }) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const on = state.helpersOn[id]
  const name = ALL_HELPERS.find((h) => h.id === id)!.name
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`${name} ${on ? 'on' : 'off'}`}
      onClick={() => { dispatch({ type: 'toggleHelper', helperId: id }); toast(`${name} turned ${on ? 'off' : 'on'}`) }}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${on ? 'bg-[#4F46E5]' : 'bg-[#D6D3CD]'}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-4.5' : 'left-0.5'}`} />
    </button>
  )
}
