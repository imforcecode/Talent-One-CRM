import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { BellRing, Copy, ExternalLink, Flame, Mail, Phone, Send, Undo2, Users, X } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { can } from '@shared/permissions'
import {
  DEFAULT_SALES_OWNER, SIGNAL_VIEWS, STATUS_LABEL, STATUS_TONE, expectedValue, filterSignals, foundAgo, outreachFor, scoutStats, type SignalView,
} from '@shared/scout'
import { SALES_TEAM } from '@shared/sales-data'
import type { JobSignal } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useDial } from '../../calls/useDial'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput, Select } from '../../components/form'
import { Dialog } from '../../components/Dialog'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { openExternal } from '../../lib/openExternal'
import { CompanyTile } from '../sales/bits'
import { BulkHandDialog } from './BulkHandDialog'

const NOW = `${TODAY}T${new Date().toTimeString().slice(0, 5)}`

export function HiringPage() {
  const { state } = useRecruitment()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<SignalView>('New')
  const [query, setQuery] = useState('')
  const list = useMemo(() => filterSignals(state.signals, view, query), [state.signals, view, query])
  const selectedId = params.get('s') ?? list[0]?.id
  const selected = state.signals.find((s) => s.id === selectedId)
  const stats = scoutStats(state, TODAY)
  const [alerts, setAlerts] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied')
  const user = useUser()
  const canHand = can(user.role, 'leads.add')
  const [picked, setPicked] = useState<string[]>([])
  const [bulk, setBulk] = useState(false)
  const pickable = list.filter((s) => s.status === 'new' || s.status === 'contacted')
  const chosen = state.signals.filter((s) => picked.includes(s.id) && (s.status === 'new' || s.status === 'contacted'))
  const allOn = pickable.length > 0 && pickable.every((s) => picked.includes(s.id))
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Companies hiring"
        subtitle={`${stats.newCount} new · ${stats.urgent} urgent · ${stats.headcountOpen} people needed. The scout checks job boards, careers pages, news, LinkedIn, Facebook and X every 10 minutes.`}
        actions={alerts === 'default' ? <Button onClick={async () => setAlerts(await Notification.requestPermission())}><BellRing size={15} /> Turn on desktop alerts</Button> : undefined} />

      <div className="flex flex-col lg:flex-row gap-3 lg:items-center mb-4">
        <div className="lg:w-96"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company, role, place or source" /></div>
        <Chips options={SIGNAL_VIEWS} value={view} onChange={setView} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 items-start">
        <Card>
          {canHand && pickable.length > 0 && (
            <div className="flex items-center gap-3 px-4 py-2.5 border-b border-[#ECEAE6] bg-[#FBFAF8] rounded-t-2xl">
              <label className="flex items-center gap-2 text-[12.5px] text-[#57554F]">
                <input type="checkbox" checked={allOn} onChange={() => setPicked(allOn ? [] : pickable.map((s) => s.id))} className="w-6 h-6 accent-[#141413]" aria-label="Select all" />
                {chosen.length ? `${chosen.length} selected` : 'Select companies to hand over together'}
              </label>
              {chosen.length > 0 && (
                <span className="ml-auto flex gap-2">
                  <Button onClick={() => setPicked([])} className="h-8!">Clear</Button>
                  <Button variant="primary" onClick={() => setBulk(true)} className="h-8!"><Users size={14} /> Hand {chosen.length} to Sales</Button>
                </span>
              )}
            </div>
          )}
          {list.length === 0 && <p className="p-10 text-center text-[13px] text-[#686661]">Nothing here. New posts show up the moment they're found.</p>}
          <ul>
            {list.map((s) => {
              const on = s.id === selected?.id
              return (
                <li key={s.id} className={`flex items-stretch border-t border-[#F3F1ED] first:border-t-0 ${on ? 'bg-[#F5F4F1]' : 'hover:bg-[#FBFAF8]'}`}>
                  {canHand && (
                    <span className="pl-4 pt-4">
                      <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} disabled={s.status === 'handed' || s.status === 'dismissed'}
                        className="w-6 h-6 accent-[#141413] disabled:opacity-30" aria-label={`Select ${s.company}`} />
                    </span>
                  )}
                  <button type="button" onClick={() => setParams({ s: s.id })} aria-current={on}
                    className="flex-1 min-w-0 text-left flex gap-3 px-4 py-3.5">
                    <CompanyTile name={s.company} size={38} />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="text-[13.5px] font-semibold truncate">{s.company}</span>
                        {s.urgent && s.status !== 'handed' && <Flame size={13} className="text-[#EA580C] shrink-0" aria-label="Urgent" />}
                      </span>
                      <span className="block text-[12.5px] text-[#3D3B37] truncate">{s.roles} · {s.city}</span>
                      <span className="block text-[12px] text-[#6B6862] mt-0.5">{s.source} · {foundAgo(s.foundAt, NOW)}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1.5 shrink-0">
                      <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
                      {s.poolMatches > 0 && <span className="text-[12px] text-[#0F7A5C] font-medium">{s.poolMatches} fit</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
        {selected ? <SignalDetail key={selected.id} s={selected} /> : <Card><p className="p-10 text-center text-[13px] text-[#686661]">Pick a company to see who to contact and what to say.</p></Card>}
      </div>
      {bulk && <BulkHandDialog signals={chosen} onClose={() => setBulk(false)} onDone={() => { setBulk(false); setPicked([]) }} />}
    </div>
  )
}

function SignalDetail({ s }: { s: JobSignal }) {
  const { state, dispatch } = useRecruitment()
  const [, setParams] = useSearchParams()
  // Keep this company open after acting on it, even when it leaves the current list.
  const keep = () => setParams({ s: s.id })
  const user = useUser()
  const toast = useToast()
  const dial = useDial()
  const navigate = useNavigate()
  const [handing, setHanding] = useState(false)
  const [dismissing, setDismissing] = useState(false)
  const pitch = outreachFor(s, { name: user.name, title: user.title, phone: state.account.callerId })
  const lead = s.leadId ? state.leads.find((l) => l.id === s.leadId) : undefined
  const open = s.status === 'new' || s.status === 'contacted'

  const contacted = (via: 'call' | 'email') => { keep(); dispatch({ type: 'contactSignal', signalId: s.id, via, at: nowStamp(), by: user.role, byName: user.name }) }

  return (
    <div className="space-y-4 min-w-0">
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <CompanyTile name={s.company} size={48} />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-bold tracking-tight">{s.company}</h2>
              <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
              {s.urgent && <Pill tone="amber">Urgent</Pill>}
            </div>
            <p className="text-[12.5px] text-[#686661]">{s.sector} · {s.city}</p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-[#FBFAF8] border border-[#ECEAE6] p-4">
          <div className="text-[15px] font-semibold">Hiring {s.roles}</div>
          <p className="text-[13px] text-[#3D3B37] mt-1">{s.angle}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px] text-[#686661]">
            <span>Found on {s.source}: {s.sourceDetail}</span>
            <span>{foundAgo(s.foundAt, NOW)}</span>
            <span>Worth about {expectedValue(s)} in fees</span>
          </div>
          <button type="button" onClick={() => openExternal(s.url)} className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] hover:underline">
            <ExternalLink size={13} /> Open the post
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[13px]">
          <Users size={15} className="text-[#0F7A5C]" />
          {s.poolMatches > 0
            ? <span><b>{s.poolMatches}</b> {s.poolMatches === 1 ? 'person' : 'people'} in our talent pool fit. Recruitment holds the CVs and sends profiles once the client agrees to terms.</span>
            : <span>No one in our pool fits yet. Recruitment would start a search.</span>}
        </div>
      </Card>

      <Card>
        <CardHeader title="Who to contact" />
        <div className="px-5 pb-5">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold">{s.contact.name}</div>
              <div className="text-[12.5px] text-[#686661]">{s.contact.title} · {s.company}</div>
              <div className="text-[12.5px] mt-1.5 space-y-0.5">
                {s.contact.phone ? <div className="tabular-nums">{s.contact.phone}</div> : <div className="text-[#B45309]">No phone number found</div>}
                <div className="break-all">{s.contact.email}</div>
              </div>
              <div className="text-[12px] text-[#6B6862] mt-1.5">Found: {s.contact.foundOn}. Business contact details only.</div>
            </div>
            {open && (
              <div className="flex flex-col gap-2 shrink-0">
                {s.contact.phone && <Button onClick={() => { contacted('call'); dial(s.contact.phone, `${s.contact.name} · ${s.company}`) }}><Phone size={15} /> Call</Button>}
                <Button onClick={() => { contacted('email'); navigate(`/inbox?compose=new&signal=${s.id}`) }}><Mail size={15} /> Email</Button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {open && (
        <Card>
          <CardHeader title="What to say" />
          <div className="px-5 pb-5 grid md:grid-cols-2 gap-4">
            <div>
              <div className="text-[12px] font-semibold text-[#686661] uppercase tracking-wide mb-2">On the phone</div>
              <ol className="space-y-1.5 text-[13px] text-[#3D3B37] list-decimal pl-4">
                {pitch.call.map((line, i) => <li key={i}>{line}</li>)}
              </ol>
              <ul className="mt-3 space-y-1 text-[12px] text-[#686661]">
                {pitch.tips.map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
            </div>
            <div className="min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-semibold text-[#686661] uppercase tracking-wide">By email</span>
                <button type="button" className="text-[12px] font-semibold text-[#4F46E5] inline-flex items-center gap-1"
                  onClick={async () => { try { await navigator.clipboard.writeText(`${pitch.emailSubject}\n\n${pitch.emailBody}`); toast('Email copied') } catch { toast('Couldn’t copy') } }}>
                  <Copy size={12} /> Copy
                </button>
              </div>
              <div tabIndex={0} role="region" aria-label="Email preview" className="rounded-xl border border-[#ECEAE6] p-3 text-[12.5px] max-h-64 overflow-y-auto">
                <div className="font-semibold">{pitch.emailSubject}</div>
                <p className="whitespace-pre-line text-[#3D3B37] mt-2">{pitch.emailBody}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-4">
        {s.status === 'handed' ? (
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span>Handed to Sales by {s.actedBy}{lead ? `. ${lead.company} is at ${lead.stage} stage.` : '.'}</span>
            {lead && can(user.role, 'leads.add') && <Link to={`/leads/${lead.id}`}><Button>Open lead</Button></Link>}
          </div>
        ) : s.status === 'dismissed' ? (
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-[#686661]">Dismissed by {s.actedBy}: {s.dismissReason}</span>
            <Button onClick={() => dispatch({ type: 'reopenSignal', signalId: s.id, by: user.role })}><Undo2 size={15} /> Reopen</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12.5px] text-[#686661]">{s.status === 'contacted' ? `Contacted by ${s.actedBy}. Hand it over once they're interested.` : 'Call or email first, or hand it straight to Sales.'}</span>
            <div className="flex gap-2">
              <Button onClick={() => setDismissing(true)}><X size={15} /> Not for us</Button>
              <Button variant="primary" onClick={() => setHanding(true)}><Send size={15} /> {user.role === 'sales' ? 'Add to my leads' : 'Hand to Sales'}</Button>
            </div>
          </div>
        )}
      </Card>
      {handing && <HandDialog s={s} onClose={() => { keep(); setHanding(false) }} />}
      {dismissing && <DismissDialog s={s} onClose={() => { keep(); setDismissing(false) }} />}
    </div>
  )
}

function HandDialog({ s, onClose }: { s: JobSignal; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const sales = user.role === 'sales'
  const [owner, setOwner] = useState(sales ? state.userId : DEFAULT_SALES_OWNER)
  const rep = SALES_TEAM.find((r) => r.id === owner)
  function hand() {
    dispatch({ type: 'handSignalToSales', signalId: s.id, leadId: newId('ld'), ownerId: owner, at: nowStamp(), by: user.role, byName: user.name })
    toast(sales ? `${s.company} added to your leads` : `${s.company} handed to ${rep?.name}`)
    onClose()
  }
  return (
    <Dialog title={sales ? 'Add to my leads' : 'Hand to Sales'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={hand}><Send size={15} /> {sales ? 'Add lead' : `Send to ${rep?.name.split(' ')[0]}`}</Button></>}>
      <p className="text-[13.5px]">This creates a lead for <b>{s.company}</b> ({s.roles}) with {s.contact.name} as the contact, the post's link, and a first step due today.</p>
      {!sales && (
        <label className="block mt-4 text-[12.5px] font-semibold text-[#3D3B37]">Sales rep
          <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full mt-1.5">{SALES_TEAM.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.team}</option>)}</Select>
        </label>
      )}
      <p className="text-[12px] text-[#6B6862] mt-3">{rep?.name.split(' ')[0] ?? 'Sales'} gets a notification straight away.</p>
    </Dialog>
  )
}

const REASONS = ['They use another agency', 'Not a sector we place', 'Too small', 'Already a client', 'Post is a scam or fake']

function DismissDialog({ s, onClose }: { s: JobSignal; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const [reason, setReason] = useState(REASONS[0]!)
  return (
    <Dialog title={`Not for us: ${s.company}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { dispatch({ type: 'dismissSignal', signalId: s.id, reason, at: nowStamp(), by: user.role, byName: user.name }); onClose() }}>Dismiss</Button></>}>
      <div className="space-y-2" role="radiogroup" aria-label="Reason">
        {REASONS.map((r) => (
          <label key={r} className="flex items-center gap-2 text-[13.5px]">
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[#141413]" /> {r}
          </label>
        ))}
      </div>
      <p className="text-[12px] text-[#6B6862] mt-3">The scout learns from this and shows fewer posts like it.</p>
    </Dialog>
  )
}

