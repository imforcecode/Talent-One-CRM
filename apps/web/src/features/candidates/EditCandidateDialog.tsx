import { useState, type FormEvent } from 'react'
import { LIMITS, isEmail } from '@shared/limits'
import { emailTaken, splitSkills } from '@shared/recruitment'
import type { Candidate } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { CandidateFields } from './CandidateFields'

export function EditCandidateDialog({ candidate: c, onClose }: { candidate: Candidate; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState({ name: c.name, headline: c.headline, location: c.location, email: c.email, phone: c.phone, skills: c.skills.join(', ') })
  const [notice, setNotice] = useState(c.notice)
  const [salary, setSalary] = useState(c.expectedSalary)

  const existing = emailTaken(state, form.email, c.id)
  const problem = form.name.trim().length < 2 ? 'Enter their full name.' : !form.headline.trim() ? 'Enter a headline.'
    : !isEmail(form.email.trim()) ? 'Enter a valid email address.' : existing ? `${existing.name} already uses this email address.` : ''

  function submit(e?: FormEvent) {
    e?.preventDefault()
    if (problem) return
    dispatch({ type: 'updateCandidate', candidateId: c.id, by: user.role, details: { ...form, skills: splitSkills(form.skills), notice, expectedSalary: salary } })
    toast('Details saved')
    onClose()
  }

  return (
    <Dialog title={`Edit ${c.name}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => submit()} disabled={!!problem}>Save</Button></>}>
      <form onSubmit={submit} className="space-y-3">
        <CandidateFields form={form} onChange={(x) => setForm({ ...form, ...x })} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Notice period"><TextInput maxLength={LIMITS.short} value={notice} onChange={(e) => setNotice(e.target.value)} /></Field>
          <Field label="Expected salary"><TextInput maxLength={LIMITS.short} value={salary} onChange={(e) => setSalary(e.target.value)} /></Field>
        </div>
        {problem && <p role="alert" className="text-[12.5px] text-[#B91C1C]">{problem}</p>}
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}
