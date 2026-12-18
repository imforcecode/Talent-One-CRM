import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CalendarClock, Plus, Send, Trash2, Users } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import {
  LEAD_STAGES, audienceOf, campaignProblem, emptyCampaign, personalise, rate, type CampaignInput,
} from '@shared/sales'
import { can } from '@shared/permissions'
import { dayLabel } from '@shared/recruitment'
import type { Campaign, CampaignStatus, LeadStage } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Dialog } from '../../components/Dialog'
import { Chips, Field, TextInput } from '../../components/form'
import { TextArea } from '../../components/TextArea'
import { Button, Card, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

const STATUS_TONE: Record<CampaignStatus, 'neutral' | 'amber' | 'green'> = { Draft: 'neutral', Scheduled: 'amber', Sent: 'green' }
const FILTERS = ['All', 'Sent', 'Scheduled', 'Draft'] as const

const when = (at?: string) => (at ? `${dayLabel(at.slice(0, 10))} ${at.slice(11, 16)}` : '')

export function CampaignsPage() {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const canSend = can(user.role, 'campaigns.send')
  const editingId = params.get('edit')
  const editing = editingId ? state.campaigns.find((c) => c.id === editingId && c.status === 'Draft') : undefined
  const creating = canSend && params.get('new') === '1'

  const list = state.campaigns.filter((c) => filter === 'All' || c.status === filter)
  const sent = state.campaigns.filter((c) => c.status === 'Sent')
  const totals = sent.reduce((t, c) => ({ r: t.r + c.recipients, o: t.o + c.opened, p: t.p + c.replied }), { r: 0, o: 0, p: 0 })

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Campaigns" subtitle="Bulk email to leads and clients. Opted-out contacts are left out, and every email has an unsubscribe line."
        actions={canSend ? <Button variant="primary" onClick={() => setParams({ new: '1' })}><Plus size={15} /> New campaign</Button> : undefined} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat label="Emails sent" value={String(totals.r)} note={`${sent.length} campaigns`} />
        <Stat label="Open rate" value={`${rate(totals.o, totals.r)}%`} note={`${totals.o} opened`} />
        <Stat label="Reply rate" value={`${rate(totals.p, totals.r)}%`} note={`${totals.p} replies`} />
        <Stat label="Scheduled" value={String(state.campaigns.filter((c) => c.status === 'Scheduled').length)} note="Waiting to go out" />
      </div>

      <div className="mb-3"><Chips options={FILTERS} value={filter} onChange={setFilter} /></div>
      <Card>
        {list.length === 0 ? <p className="p-10 text-center text-[13px] text-[#686661]">No campaigns here.</p> : (
          <ul className="divide-y divide-[#F3F1ED]">
            {list.map((c) => (
              <li key={c.id} className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><span className="text-[14px] font-semibold">{c.name}</span><Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill></div>
                  <div className="text-[12.5px] text-[#686661] truncate">{c.subject || 'No subject yet'}</div>
                  <div className="text-[12px] text-[#8A877F] mt-0.5">{audienceLabel(c)}{c.sendAt ? ` · ${c.status === 'Sent' ? 'Sent' : 'Sends'} ${when(c.sendAt)}` : ''}</div>
                </div>
                {c.status === 'Sent' ? (
                  <div className="flex gap-6 text-[12.5px]">
                    <Metric label="Sent" value={String(c.recipients)} />
                    <Metric label="Opened" value={`${rate(c.opened, c.recipients)}%`} />
                    <Metric label="Replied" value={`${rate(c.replied, c.recipients)}%`} />
                  </div>
                ) : c.status === 'Scheduled' ? (
                  <div className="flex items-center gap-2 text-[12.5px] text-[#686661]"><CalendarClock size={15} /> {c.recipients} recipients</div>
                ) : (
                  <div className="flex gap-2">
                    {canSend && <Button onClick={() => setParams({ edit: c.id })}>Edit</Button>}
                    <Button aria-label={`Delete ${c.name}`} onClick={() => { dispatch({ type: 'deleteCampaign', campaignId: c.id }); toast('Draft deleted') }}><Trash2 size={15} /></Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {(creating || editing) && (
        <CampaignDialog key={editing?.id ?? 'new'} campaign={editing} onClose={() => setParams({})} />
      )}
    </div>
  )
}

function audienceLabel(c: Campaign): string {
  const parts = [] as string[]
  if (c.audience.stages.length) parts.push(`${c.audience.stages.map((s) => LEAD_STAGES.find((x) => x.id === s)!.label).join(', ')} leads`)
  if (c.audience.clients) parts.push('clients')
  return `To ${parts.join(' and ') || 'nobody yet'}${c.audience.sector ? ` in ${c.audience.sector}` : ''}`
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card className="p-4">
      <div className="text-[12px] text-[#686661]">{label}</div>
      <div className="text-[22px] font-bold tabular-nums mt-1">{value}</div>
      <div className="text-[12px] text-[#8A877F]">{note}</div>
    </Card>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="text-right"><div className="text-[15px] font-bold tabular-nums">{value}</div><div className="text-[11.5px] text-[#8A877F]">{label}</div></div>
}

const PICKABLE: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won']

function CampaignDialog({ campaign, onClose }: { campaign?: Campaign; onClose: () => void }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [id] = useState(() => campaign?.id ?? newId('cp'))
  const [c, setC] = useState<CampaignInput>(() => campaign
    ? { name: campaign.name, subject: campaign.subject, body: campaign.body, audience: campaign.audience }
    : emptyCampaign(state.account.signature))
  const [scheduleAt, setScheduleAt] = useState(`${TODAY}T08:00`)
  const [confirming, setConfirming] = useState<'now' | 'schedule' | null>(null)
  const [tried, setTried] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const people = useMemo(() => audienceOf(state, c.audience), [state, c.audience])
  const sample = people[0]
  const problem = campaignProblem(c) ?? (people.length === 0 ? 'Pick who it goes to: no one matches yet.' : null)

  const setAudience = (a: Partial<CampaignInput['audience']>) => setC({ ...c, audience: { ...c.audience, ...a } })
  const toggleStage = (s: LeadStage) => setAudience({ stages: c.audience.stages.includes(s) ? c.audience.stages.filter((x) => x !== s) : [...c.audience.stages, s] })

  /** Puts a merge field where the cursor is in the message. */
  function insert(token: string) {
    const el = bodyRef.current
    const at = el ? el.selectionStart : c.body.length
    setC({ ...c, body: c.body.slice(0, at) + token + c.body.slice(el ? el.selectionEnd : at) })
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + token.length, at + token.length) })
  }

  function saveDraft(quiet = false) {
    dispatch({ type: 'saveCampaign', campaign: c, id, ownerId: state.userId })
    if (!quiet) { toast('Draft saved'); onClose() }
  }

  function send(mode: 'now' | 'schedule') {
    setTried(true)
    if (problem) return
    if (!confirming) { setConfirming(mode); return }
    saveDraft(true)
    dispatch({ type: 'sendCampaign', campaignId: id, at: nowStamp(), by: user.role, byName: user.name, schedule: mode === 'schedule' ? scheduleAt : undefined })
    toast(mode === 'now' ? `Sent to ${people.length} people` : `Scheduled for ${when(scheduleAt)}`)
    onClose()
  }

  return (
    <Dialog title={campaign ? 'Edit campaign' : 'New campaign'} onClose={onClose}
      footer={confirming ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
          <span className="text-[13px] flex-1">{confirming === 'now' ? `Send to ${people.length} people now?` : `Send to ${people.length} people on ${when(scheduleAt)}?`}</span>
          <Button onClick={() => setConfirming(null)}>Back</Button>
          <Button variant="primary" onClick={() => send(confirming)}><Send size={15} /> {confirming === 'now' ? 'Send now' : 'Schedule'}</Button>
        </div>
      ) : (
        <>
          <Button onClick={() => saveDraft()}>Save draft</Button>
          <Button onClick={() => send('schedule')}><CalendarClock size={15} /> Schedule</Button>
          <Button variant="primary" onClick={() => send('now')}><Send size={15} /> Send now</Button>
        </>
      )}>
      <div className="space-y-3">
        <Field label="Campaign name (only you see this)"><TextInput maxLength={LIMITS.name} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="e.g. January shutdown crews" /></Field>
        <div>
          <span className="text-[12px] font-medium text-[#3D3B37]">Who it goes to</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {PICKABLE.map((s) => {
              const on = c.audience.stages.includes(s)
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => toggleStage(s)}
                  className={`h-8 px-3 rounded-lg text-[12.5px] ${on ? 'bg-[#141413] text-white font-semibold' : 'bg-white border border-[#E3E0DA] text-[#57554F]'}`}>
                  {LEAD_STAGES.find((x) => x.id === s)!.label} leads
                </button>
              )
            })}
            <button type="button" aria-pressed={c.audience.clients} onClick={() => setAudience({ clients: !c.audience.clients })}
              className={`h-8 px-3 rounded-lg text-[12.5px] ${c.audience.clients ? 'bg-[#141413] text-white font-semibold' : 'bg-white border border-[#E3E0DA] text-[#57554F]'}`}>
              Clients
            </button>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex-1"><TextInput value={c.audience.sector} onChange={(e) => setAudience({ sector: e.target.value })} placeholder="Only this sector (optional), e.g. logistics" aria-label="Sector" /></div>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#57554F] whitespace-nowrap"><Users size={14} /> {people.length} {people.length === 1 ? 'person' : 'people'}</span>
          </div>
        </div>
        <Field label="Subject"><TextInput maxLength={LIMITS.subject} value={c.subject} onChange={(e) => setC({ ...c, subject: e.target.value })} /></Field>
        <Field label="Message">
          <TextArea ref={bodyRef} rows={7} value={c.body} onChange={(e) => setC({ ...c, body: e.target.value })} />
        </Field>
        <div className="flex gap-1.5 text-[12px] text-[#686661] items-center">
          Insert:
          {['{{first_name}}', '{{company}}'].map((t) => <button key={t} type="button" onClick={() => insert(t)} className="px-2 h-6 rounded-md bg-[#F1EFEB] font-mono text-[11.5px]">{t}</button>)}
        </div>
        {sample && c.body.trim() && (
          <div className="rounded-xl border border-[#ECEAE6] bg-[#FBFAF8] p-3 text-[12.5px]">
            <div className="text-[11.5px] text-[#8A877F] mb-1">Preview for {sample.name}, {sample.company}</div>
            <div className="font-semibold mb-1">{personalise(c.subject, sample)}</div>
            <div className="whitespace-pre-wrap text-[#3D3B37]">{personalise(c.body, sample)}</div>
            <div className="text-[11px] text-[#8A877F] mt-2">Don’t want these emails? Unsubscribe. (Added automatically.)</div>
          </div>
        )}
        <Field label="Schedule for"><TextInput type="datetime-local" value={scheduleAt} min={`${TODAY}T00:00`} onChange={(e) => setScheduleAt(e.target.value)} /></Field>
        {tried && problem && <p role="alert" className="text-[12.5px] text-[#B91C1C]">{problem}</p>}
      </div>
    </Dialog>
  )
}
