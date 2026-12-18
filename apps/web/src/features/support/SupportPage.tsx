import { useState } from 'react'
import { LifeBuoy, Plus } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { LIMITS, cleanText } from '@shared/limits'
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS_LABEL, TICKET_STATUS_TONE, whenLabel, type TicketCategory, type TicketPriority } from '@shared/security'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Field, Select, TextInput } from '../../components/form'
import { TextArea } from '../../components/TextArea'
import { Button, Card, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { TicketThread } from '../admin/TicketsPage'

/** Everyone: ask IT for help and follow your tickets. You only ever see your own. */
export function SupportPage() {
  const { state } = useRecruitment()
  const [raising, setRaising] = useState(state.tickets.length === 0)
  const [openId, setOpenId] = useState<string | null>(state.tickets[0]?.id ?? null)
  const open = state.tickets.find((t) => t.id === openId)
  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Help & support" subtitle="Something not working, need access, or worried about a suspicious email? Tell IT here."
        actions={!raising ? <Button variant="primary" onClick={() => setRaising(true)}><Plus size={15} /> New ticket</Button> : undefined} />
      <div className="grid xl:grid-cols-[380px_1fr] gap-4 items-start">
        <Card>
          <div className="px-5 pt-4 pb-2 text-[13px] font-semibold">Your tickets</div>
          <ul>
            {state.tickets.length === 0 && <li className="px-5 pb-5 text-[13px] text-[#686661]">You haven't raised any tickets.</li>}
            {state.tickets.map((t) => (
              <li key={t.id} className="border-t border-[#F3F1ED]">
                <button type="button" onClick={() => { setOpenId(t.id); setRaising(false) }} className={`w-full text-left px-5 py-3 hover:bg-[#FBFAF8] ${t.id === openId && !raising ? 'bg-[#F5F8FF]' : ''}`}>
                  <div className="flex items-center gap-2"><span className="text-[13px] font-semibold flex-1 truncate">#{t.number} {t.subject}</span><Pill tone={TICKET_STATUS_TONE[t.status]}>{TICKET_STATUS_LABEL[t.status]}</Pill></div>
                  <div className="text-[12px] text-[#8A877F]">{t.category} · {whenLabel(t.createdAt, TODAY)}</div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {raising ? <NewTicket onDone={(id) => { setOpenId(id); setRaising(false) }} onCancel={state.tickets.length ? () => setRaising(false) : undefined} />
          : open ? <TicketThread key={open.id} ticket={open} />
            : <Card className="p-10 text-center text-[13px] text-[#686661]"><LifeBuoy className="mx-auto mb-2 text-[#A8A29E]" /> Pick a ticket.</Card>}
      </div>
    </div>
  )
}

function NewTicket({ onDone, onCancel }: { onDone: (id: string) => void; onCancel?: () => void }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [f, setF] = useState({ subject: '', category: 'Bug' as TicketCategory, priority: 'Normal' as TicketPriority, text: '' })
  const valid = f.subject.trim().length >= 4 && f.text.trim().length >= 10
  const send = () => {
    const id = newId('tk'), at = nowStamp()
    const number = Math.max(1042, ...state.tickets.map((t) => t.number)) + 1
    dispatch({ type: 'raiseTicket', at, ticket: { id, number, subject: f.subject.trim(), category: f.category, priority: f.priority, status: 'open', from: { name: user.name, email: user.email, role: user.role }, createdAt: at, messages: [{ by: user.name, it: false, at, text: f.text.trim() }] } })
    toast(`Ticket #${number} sent to IT`)
    onDone(id)
  }
  return (
    <Card className="p-5 space-y-3">
      <h2 className="text-[16px] font-bold">New ticket</h2>
      <Field label="Short summary"><TextInput value={f.subject} maxLength={LIMITS.subject} placeholder="e.g. Can't open a call recording" onChange={(e) => setF({ ...f, subject: cleanText(e.target.value, LIMITS.subject) })} autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="What's it about?"><Select className="w-full" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as TicketCategory })}>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="How urgent?"><Select className="w-full" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as TicketPriority })}>{TICKET_PRIORITIES.map((p) => <option key={p}>{p}</option>)}</Select></Field>
      </div>
      <Field label="What happened?"><TextArea rows={6} value={f.text} maxLength={LIMITS.message} placeholder="What were you doing, what did you expect, and what happened instead?" onChange={(e) => setF({ ...f, text: cleanText(e.target.value, LIMITS.message) })} /></Field>
      <div className="flex items-center gap-3">
        <span className="text-[11.5px] text-[#8A877F]">Never put a password or sign-in code in a ticket. IT will never ask for one.</span>
        <div className="flex-1" />
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button variant="primary" disabled={!valid} onClick={send}>Send to IT</Button>
      </div>
    </Card>
  )
}
