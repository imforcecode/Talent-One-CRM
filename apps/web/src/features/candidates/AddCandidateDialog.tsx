import { useState, type FormEvent } from 'react'
import { isEmail } from '@shared/limits'
import { emailTaken, splitSkills } from '@shared/recruitment'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/form'
import { Button } from '../../components/ui'
import { CandidateFields, CvPicker, type CandidateForm } from './CandidateFields'

const EMPTY: CandidateForm = { name: '', headline: '', location: '', email: '', phone: '', skills: '' }

export function AddCandidateDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [cv, setCv] = useState<File | null>(null)
  const [cvError, setCvError] = useState('')

  const emailOk = isEmail(form.email.trim())
  const existing = emailTaken(state, form.email)
  const valid = form.name.trim().length > 1 && !!form.headline.trim() && emailOk && !existing

  function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!valid) return
    const id = `c-${Date.now()}`
    dispatch({ type: 'addCandidate', id, by: user.role, candidate: { ...form, skills: splitSkills(form.skills) } })
    if (cv) dispatch({ type: 'attachCv', candidateId: id, fileName: cv.name, size: cv.size, by: user.role })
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
        <CandidateFields form={form} onChange={(c) => setForm({ ...form, ...c })} />
        {form.email && !emailOk && <p className="text-[12px] text-[#B91C1C]">Enter a valid email address.</p>}
        {existing && <p role="alert" className="text-[12.5px] text-[#B91C1C]">{existing.name} already uses this email address. <button type="button" className="font-semibold underline" onClick={() => { onClose(); onAdded(existing.id) }}>Open their profile</button></p>}
        <Field label="CV (PDF or Word, up to 10 MB)">
          <CvPicker label={cv ? 'Choose another' : 'Upload CV'} fileName={cv?.name} onPick={(f) => { setCv(f); setCvError('') }} onProblem={setCvError} />
        </Field>
        {cvError && <p role="alert" className="text-[12px] text-[#B91C1C]">{cvError}</p>}
        <p className="text-[12px] text-[#6B6862]">They'll get an email asking for POPIA consent before their details can be shared with clients.</p>
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}
