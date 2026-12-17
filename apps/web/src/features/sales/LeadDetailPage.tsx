import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CalendarPlus, Check, Flame, Lock, Mail, Phone, Trophy, X } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { LEAD_STAGES, OPEN_STAGES, isOpen, repOf, stageInfo } from '@shared/sales'
import { SALES_TEAM } from '@shared/sales-data'
import { rand } from '@shared/insights'
import { PERMISSION_DENIED, can } from '@shared/permissions'
import { durationLabel, relativeDay } from '@shared/recruitment'
import type { Lead, LeadStage } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useDial } from '../../calls/useDial'
import { useToast } from '../../components/Toast'
import { BackLink } from '../../components/PageHeader'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { CompanyTile, StagePill } from './bits'
import { dueText, dueTone } from './format'
import { Timeline } from './Timeline'
import { BookMeetingDialog } from './BookMeetingDialog'
import { SlaCard } from '../sla/SlaCard'
import { canOpen } from '../../config/navigation'

export function LeadDetailPage() {
  const { id } = useParams()
  const { state } = useRecruitment()
  const lead = state.leads.find((l) => l.id === id)
  if (!lead) {
    return <div className="max-w-375 mx-auto"><BackLink to="/leads" label="Leads" /><p className="text-[13px] text-[#686661]">That lead isn't in the CRM.</p></div>
  }
  return <LeadView key={lead.id} lead={lead} />
}

function LeadView({ lead }: { lead: Lead }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const dial = useDial()
  const toast = useToast()
  const navigate = useNavigate()
  const [losing, setLosing] = useState(false)
  const [booking, setBooking] = useState(false)
  const canEdit = can(user.role, 'leads.edit')
  const client = state.clients.find((c) => c.leadId === lead.id || c.company === lead.company)
  const emails = state.messages.filter((m) => m.folder !== 'trash' && m.links.some((l) => l.kind === 'lead' && l.id === lead.id))
  const calls = state.calls.filter((c) => c.links.some((l) => l.kind === 'lead' && l.id === lead.id))

  function move(stage: LeadStage) {
    if (stage === lead.stage) return
    if (stage === 'lost') { setLosing(true); return }
    dispatch({ type: 'moveLead', leadId: lead.id, stage, at: nowStamp(), byName: user.name, clientId: newId('cl'), taskId: newId('t') })
    toast(stage === 'won' ? `${lead.company} won. Added to Clients, with a hand-over task for Recruitment` : `Moved to ${stageInfo(stage).label}`)
  }

  const email = () => navigate(`/inbox?compose=new&to=${encodeURIComponent(lead.contact.email)}`)

  return (
    <div className="max-w-375 mx-auto">
      <BackLink to="/leads" label="Leads" />
      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <CompanyTile name={lead.company} size={52} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[22px] md:text-[24px] font-bold tracking-tight">{lead.company}</h1>
              <StagePill stage={lead.stage} />
            </div>
            <p className="text-[13px] text-[#686661]">{[lead.sector, lead.city, rand(lead.value)].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && isOpen(lead) && (
            <Button onClick={() => dispatch({ type: 'toggleHot', leadId: lead.id })} aria-pressed={lead.hot}
              className={lead.hot ? 'border-[#FDBA74]! bg-[#FFF7ED]! text-[#C2410C]!' : ''}>
              <Flame size={15} /> {lead.hot ? 'Hot' : 'Mark hot'}
            </Button>
          )}
          {lead.contact.phone && <Button onClick={() => dial(lead.contact.phone, `${lead.contact.name} · ${lead.company}`)}><Phone size={15} /> Call</Button>}
          {lead.contact.email && <Button onClick={email}><Mail size={15} /> Email</Button>}
          {canEdit && isOpen(lead) && <Button onClick={() => setBooking(true)}><CalendarPlus size={15} /> Book meeting</Button>}
          {canEdit && isOpen(lead) && <Button variant="primary" onClick={() => move('won')}><Trophy size={15} /> Mark won</Button>}
        </div>
      </div>

      {!canEdit && (
        <div role="note" className="mb-3 flex items-center gap-2.5 rounded-xl bg-[#EEF4FF] text-[#1E3A8A] px-4 py-2.5 text-[13px]">
          <Lock size={14} /> {PERMISSION_DENIED['leads.edit']} {repOf(lead.ownerId) ? `${repOf(lead.ownerId)!.name} is looking after it.` : ''}
        </div>
      )}
      <StageBar lead={lead} onMove={canEdit ? move : undefined} />

      <div className="grid xl:grid-cols-[1fr_360px] gap-4 items-start mt-4">
        <div className="space-y-4 min-w-0">
          {isOpen(lead) && <NextStepCard lead={lead} readOnly={!canEdit} />}
          {(isOpen(lead) || state.proposals.some((p) => p.leadId === lead.id)) && <SlaCard lead={lead} />}
          {lead.stage === 'won' && (
            <Card className="p-5 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F0FDF4] text-[#15803D] grid place-items-center"><Trophy size={17} /></span>
              <div className="flex-1 text-[13px]">Won {lead.closedAt && relativeDay(lead.closedAt, TODAY).toLowerCase()}. {client ? 'This company is now a client.' : ''}</div>
              {client && canOpen(user.role, '/clients') && <Link to={`/clients/${client.id}`} className="text-[13px] font-semibold text-[#1D4ED8]">Open client</Link>}
            </Card>
          )}
          {lead.stage === 'lost' && (
            <Card className="p-5 text-[13px]">
              <b>Lost</b>{lead.lostReason ? `: ${lead.lostReason}` : ''}.{canEdit && <> <button type="button" className="text-[#1D4ED8] font-medium" onClick={() => move('contacted')}>Reopen</button></>}
            </Card>
          )}
          <Timeline target={{ kind: 'lead', id: lead.id }} activity={lead.activity} />
        </div>

        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Contact" />
            <div className="px-5 pb-5 text-[13px] space-y-2">
              <div><div className="font-semibold">{lead.contact.name || 'No contact yet'}</div><div className="text-[#686661]">{lead.contact.title}</div></div>
              <Row label="Phone">{lead.contact.phone
                ? <button type="button" className="text-[#1D4ED8] font-medium tabular-nums" onClick={() => dial(lead.contact.phone, `${lead.contact.name} · ${lead.company}`)}>{lead.contact.phone}</button>
                : <span className="text-[#B45309]">No number yet, email instead</span>}</Row>
              <Row label="Email">{lead.contact.email ? <button type="button" className="text-[#1D4ED8] font-medium break-all text-left" onClick={email}>{lead.contact.email}</button> : '—'}</Row>
            </div>
          </Card>
          <Card>
            <CardHeader title="Details" />
            <div className="px-5 pb-5 text-[13px] space-y-2">
              <Row label="Value">{rand(lead.value)}</Row>
              <Row label="Roles">{lead.roles || '—'}</Row>
              <Row label="Source">{lead.source}{lead.handedOverBy ? ` · ${lead.handedOverBy}` : ''}</Row>
              <Row label="Created">{relativeDay(lead.createdAt, TODAY)}</Row>
              <Row label="Owner">
                {!canEdit ? (repOf(lead.ownerId)?.name ?? 'Unassigned') : <Select value={lead.ownerId} aria-label="Owner" className="h-8 w-full"
                  onChange={(e) => { dispatch({ type: 'assignLead', leadId: lead.id, ownerId: e.target.value, at: nowStamp(), byName: user.name }); toast(`Assigned to ${repOf(e.target.value)?.name}`) }}>
                  {SALES_TEAM.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </Select>}
              </Row>
            </div>
          </Card>
          {(emails.length > 0 || calls.length > 0) && (
            <Card>
              <CardHeader title="Emails and calls" />
              <ul className="px-3 pb-3">
                {calls.map((c) => (
                  <li key={c.id}><Link to={`/calls/${c.id}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#FBFAF8]">
                    <Phone size={14} className="text-[#8A877F]" />
                    <span className="flex-1 min-w-0 text-[13px] truncate">{c.direction} call · {durationLabel(c.duration)}</span>
                    <span className="text-[11.5px] text-[#8A877F]">{relativeDay(c.date, TODAY)}</span>
                  </Link></li>
                ))}
                {emails.map((m) => (
                  <li key={m.id}><Link to={`/inbox?folder=${m.folder}&m=${m.id}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#FBFAF8]">
                    <Mail size={14} className="text-[#8A877F]" />
                    <span className="flex-1 min-w-0 text-[13px] truncate">{m.subject}</span>
                    <span className="text-[11.5px] text-[#8A877F]">{relativeDay(m.at.slice(0, 10), TODAY)}</span>
                  </Link></li>
                ))}
              </ul>
            </Card>
          )}
          {canEdit && isOpen(lead) && <button type="button" onClick={() => setLosing(true)} className="text-[12.5px] text-[#B91C1C] font-medium px-1">Mark as lost…</button>}
        </div>
      </div>

      {booking && <BookMeetingDialog initial={{ kind: 'lead', id: lead.id }} onClose={() => setBooking(false)} />}
      {losing && <LostDialog lead={lead} onClose={() => setLosing(false)} />}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center gap-3"><span className="w-16 shrink-0 text-[#8A877F]">{label}</span><span className="flex-1 min-w-0">{children}</span></div>
}

/** New → … → Won. Click a step to move the lead there. */
function StageBar({ lead, onMove }: { lead: Lead; onMove?: (s: LeadStage) => void }) {
  const steps = LEAD_STAGES.filter((s) => (OPEN_STAGES as string[]).includes(s.id) || s.id === 'won')
  const at = steps.findIndex((s) => s.id === lead.stage)
  return (
    <Card className="p-2">
      <ol className="flex gap-1 overflow-x-auto">
        {steps.map((s, i) => {
          const done = lead.stage !== 'lost' && i <= at
          const current = s.id === lead.stage
          return (
            <li key={s.id} className="flex-1 min-w-24">
              <button type="button" disabled={!onMove} onClick={() => onMove?.(s.id)} aria-current={current ? 'step' : undefined}
                className={`w-full h-9 rounded-lg text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  current ? 'bg-[#141413] text-white' : done ? 'bg-[#EEF2FF] text-[#3730A3]' : 'text-[#8A877F] hover:bg-[#F5F4F1]'}`}>
                {done && !current && <Check size={13} />}{s.label}
              </button>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function NextStepCard({ lead, readOnly }: { lead: Lead; readOnly?: boolean }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [editing, setEditing] = useState(!lead.nextStep && !readOnly)
  const [text, setText] = useState(lead.nextStep)
  const [due, setDue] = useState(lead.nextDue || TODAY)
  const [time, setTime] = useState(lead.nextTime ?? '')

  function save() {
    dispatch({ type: 'setNextStep', leadId: lead.id, nextStep: text, nextDue: due, nextTime: time })
    setEditing(false)
    toast('Next step saved')
  }

  function done() {
    dispatch({ type: 'logActivity', target: { kind: 'lead', id: lead.id }, kind: 'note', text: `Done: ${lead.nextStep}`, id: newId('a'), at: nowStamp(), byName: user.name })
    dispatch({ type: 'setNextStep', leadId: lead.id, nextStep: '', nextDue: '' })
    setText(''); setTime(''); setEditing(true)
    toast('Marked done. What happens next?')
  }

  return (
    <Card>
      <CardHeader title="Next step" />
      <div className="px-5 pb-5">
        {readOnly ? (
          <div>
            <div className="text-[14px] font-semibold">{lead.nextStep || 'No next step set yet'}</div>
            {lead.nextDue && <div className={`text-[12.5px] ${dueTone(lead)}`}>{dueText(lead)}</div>}
          </div>
        ) : !editing && lead.nextStep ? (
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold">{lead.nextStep}</div>
              {lead.nextDue && <div className={`text-[12.5px] ${dueTone(lead)}`}>{dueText(lead)}</div>}
            </div>
            <Button onClick={() => setEditing(true)}>Change</Button>
            <Button variant="primary" onClick={done}><Check size={15} /> Done</Button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="flex-1"><Field label="What happens next"><TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Send proposal" /></Field></div>
            <Field label="Due"><TextInput type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
            <Field label="Time"><TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
            <div className="flex gap-2">
              {lead.nextStep && <Button onClick={() => { setText(lead.nextStep); setEditing(false) }}>Cancel</Button>}
              <Button variant="primary" onClick={save} disabled={!text.trim()}>Save</Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

function LostDialog({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const REASONS = ['Went with another agency', 'Hiring in-house', 'No budget', 'Roles put on hold', 'No response']
  function save() {
    dispatch({ type: 'moveLead', leadId: lead.id, stage: 'lost', at: nowStamp(), byName: user.name, lostReason: reason })
    toast(`${lead.company} marked as lost`)
    onClose()
  }
  return (
    <Dialog title={`Why was ${lead.company} lost?`} onClose={onClose}
      footer={<><Button onClick={onClose}><X size={15} /> Cancel</Button><Button variant="primary" onClick={save} disabled={!reason.trim()}>Mark as lost</Button></>}>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {REASONS.map((r) => <button key={r} type="button" onClick={() => setReason(r)}><Pill tone={reason === r ? 'blue' : 'neutral'}>{r}</Pill></button>)}
      </div>
      <Field label="Reason"><TextInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="So the team can learn from it" /></Field>
    </Dialog>
  )
}
