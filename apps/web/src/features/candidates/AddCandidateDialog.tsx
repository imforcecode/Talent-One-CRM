import { useState, type FormEvent } from 'react'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { LIMITS } from '@shared/limits'

const EMPTY = { name: '', headline: '', location: '', email: '', phone: '', skills: '' }

export function AddCandidateDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const emailOk = /^\S+@\S+\.\S+$/.test(form.email)
  const valid = form.name.trim().length > 1 && form.headline.trim() && emailOk

  function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!valid) return
    const id = `c-${Date.now()}`
    dispatch({
      type: 'addCandidate',
      id,
      by: user.role,
      candidate: { ...form, skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean) },
    })
    toast(`${form.name.trim()} added. A POPIA consent request was sent to ${form.email.trim()}`)
    onClose()
    onAdded(id)
  }

  return (
    <Dialog title="Add candidate" onClose={onClose}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={() => submit()} disabled={!valid}>Add candidate</Button>
      </>}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Full name"><TextInput maxLength={LIMITS.name} value={form.name} onChange={set('name')} autoFocus placeholder="e.g. Thandeka Zulu" /></Field>
        <Field label="Headline"><TextInput value={form.headline} onChange={set('headline')} placeholder="e.g. Fitter & Turner" /></Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Email"><TextInput type="email" value={form.email} onChange={set('email')} placeholder="name@example.co.za" /></Field>
          <Field label="Phone"><TextInput type="tel" value={form.phone} onChange={set('phone')} placeholder="+27 …" /></Field>
        </div>
        <Field label="Location"><TextInput value={form.location} onChange={set('location')} placeholder="e.g. Durban" /></Field>
        <Field label="Skills (comma separated)"><TextInput value={form.skills} onChange={set('skills')} placeholder="PLC, fault finding, shift work" /></Field>
        {form.email && !emailOk && <p className="text-[12px] text-[#B91C1C]">Enter a valid email address.</p>}
        <p className="text-[11.5px] text-[#8A877F]">They'll get an email asking for POPIA consent before their details can be shared with clients.</p>
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}
