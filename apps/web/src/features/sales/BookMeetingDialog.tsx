import { useState } from 'react'
import { TODAY } from '@shared/comms-data'
import { addMinutes, clashesAt, firstFreeStart } from '@shared/recruitment'
import { isOpen } from '@shared/sales'
import type { EventKind, LinkRef } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { ClashNotice } from '../../components/ClashNotice'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

const STARTS = ['10:00', '09:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '08:00']

const KINDS: { kind: EventKind; label: string }[] = [
  { kind: 'client', label: 'Meeting' }, { kind: 'call', label: 'Call' }, { kind: 'review', label: 'Review' }, { kind: 'admin', label: 'Internal' },
]

/** Sales version of "Schedule interview": book a meeting or call with a lead or client. */
export function BookMeetingDialog({ onClose, initial }: { onClose: () => void; initial?: LinkRef }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [about, setAbout] = useState(initial ? `${initial.kind}:${initial.id}` : '')
  const [kind, setKind] = useState<EventKind>('client')
  const [title, setTitle] = useState('Discovery meeting')
  const [date, setDate] = useState(TODAY)
  const [start, setStart] = useState<string>(() => firstFreeStart(state, TODAY, 30, STARTS))
  const [length, setLength] = useState('30')
  const [where, setWhere] = useState('Microsoft Teams')

  const [k, id] = about.split(':') as [LinkRef['kind'] | '', string]
  const lead = k === 'lead' ? state.leads.find((l) => l.id === id) : undefined
  const client = k === 'client' ? state.clients.find((c) => c.id === id) : undefined
  const who = lead?.company ?? client?.company ?? ''

  const clashes = clashesAt(state, date, start, Number(length))

  function save() {
    dispatch({
      type: 'addEvent', id: newId('e'), at: nowStamp(), byName: user.name,
      event: { date, start, end: addMinutes(start, Number(length)), kind, title, with: who || 'Internal', where, links: lead || client ? [{ kind: k as 'lead' | 'client', id }] : [] },
    })
    toast(`${title} booked for ${date === TODAY ? 'today' : date} at ${start}`)
    onClose()
  }

  return (
    <Dialog title="Book a meeting" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={!title.trim() || !date || !start}>{clashes.length ? 'Book anyway' : 'Book'}</Button></>}>
      <div className="space-y-3">
        <Field label="With">
          <Select value={about} onChange={(e) => setAbout(e.target.value)} className="w-full">
            <option value="">No lead or client (internal)</option>
            <optgroup label="Leads">{state.leads.filter(isOpen).map((l) => <option key={l.id} value={`lead:${l.id}`}>{l.company} · {l.contact.name}</option>)}</optgroup>
            <optgroup label="Clients">{state.clients.map((c) => <option key={c.id} value={`client:${c.id}`}>{c.company}</option>)}</optgroup>
          </Select>
        </Field>
        <div className="grid grid-cols-[1fr_140px] gap-3">
          <Field label="Title"><TextInput maxLength={LIMITS.title} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Type"><Select value={kind} onChange={(e) => setKind(e.target.value as EventKind)} className="w-full">{KINDS.map((x) => <option key={x.kind} value={x.kind}>{x.label}</option>)}</Select></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Start"><TextInput type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Length">
            <Select value={length} onChange={(e) => setLength(e.target.value)} className="w-full">{['15', '30', '45', '60', '90'].map((m) => <option key={m} value={m}>{m} min</option>)}</Select>
          </Field>
        </div>
        <ClashNotice clashes={clashes} />
        <Field label="Where"><TextInput value={where} onChange={(e) => setWhere(e.target.value)} /></Field>
      </div>
    </Dialog>
  )
}
