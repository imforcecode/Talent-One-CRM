import { useState } from 'react'
import { LEAD_SOURCES, type NewLead } from '@shared/sales'
import { SALES_TEAM } from '@shared/sales-data'
import { isEmail } from '@shared/mail'
import type { LeadSource } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

const SOURCES = LEAD_SOURCES.filter((s) => s !== 'Import')

export function NewLeadDialog({ onClose, onAdded }: { onClose: () => void; onAdded?: (id: string) => void }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [tried, setTried] = useState(false)
  const [f, setF] = useState({
    company: '', sector: '', city: '', name: '', title: '', email: '', phone: '', value: '', roles: '',
    source: (user.role === 'hr' ? 'HR handoff' : user.role === 'management' ? 'Manager' : 'Inbound') as LeadSource,
    ownerId: SALES_TEAM.some((r) => r.id === state.userId) ? state.userId : SALES_TEAM[0]!.id,
    nextStep: 'First call', nextDue: '',
  })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const problems = [
    !f.company.trim() && 'Add the company name.',
    !f.name.trim() && 'Add a contact person.',
    f.email.trim() && !isEmail(f.email) && 'That email address doesn’t look right.',
    !f.email.trim() && !f.phone.trim() && 'Add an email address or a phone number.',
  ].filter(Boolean) as string[]

  function save() {
    setTried(true)
    if (problems.length) return
    const id = newId('ld')
    const lead: NewLead = {
      company: f.company, sector: f.sector, city: f.city,
      contact: { name: f.name, title: f.title, email: f.email, phone: f.phone },
      value: Number(f.value.replace(/[^\d.]/g, '')) || 0, roles: f.roles, source: f.source, ownerId: f.ownerId,
      nextStep: f.nextStep, nextDue: f.nextDue,
    }
    dispatch({ type: 'addLead', lead, id, at: nowStamp(), by: user.role, byName: user.name })
    toast(`${f.company.trim()} added to Leads`)
    onClose()
    onAdded?.(id)
  }

  return (
    <Dialog title="New lead" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add lead</Button></>}>
      <div className="space-y-3">
        <Field label="Company"><TextInput maxLength={LIMITS.company} value={f.company} onChange={set('company')} placeholder="e.g. Umvoti Water Services" autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sector"><TextInput value={f.sector} onChange={set('sector')} placeholder="e.g. Utilities" /></Field>
          <Field label="City"><TextInput value={f.city} onChange={set('city')} placeholder="e.g. Durban" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact person"><TextInput maxLength={LIMITS.name} value={f.name} onChange={set('name')} /></Field>
          <Field label="Their job title"><TextInput maxLength={LIMITS.title} value={f.title} onChange={set('title')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email"><TextInput type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="Phone"><TextInput type="tel" value={f.phone} onChange={set('phone')} placeholder="+27 …" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Roles they need"><TextInput value={f.roles} onChange={set('roles')} placeholder="e.g. 3 C&I technicians" /></Field>
          <Field label="Expected fee (R)"><TextInput type="number" value={f.value} onChange={set('value')} placeholder="e.g. 250000" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Source">
            <Select value={f.source} onChange={set('source')} className="w-full">{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>
          </Field>
          <Field label="Owner">
            <Select value={f.ownerId} onChange={set('ownerId')} className="w-full">{SALES_TEAM.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.team}</option>)}</Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Next step"><TextInput value={f.nextStep} onChange={set('nextStep')} /></Field>
          <Field label="Due"><TextInput type="date" value={f.nextDue} onChange={set('nextDue')} /></Field>
        </div>
        {tried && problems.length > 0 && <p role="alert" className="text-[12.5px] text-[#B91C1C]">{problems[0]}</p>}
      </div>
    </Dialog>
  )
}
