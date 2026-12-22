import { useRef } from 'react'
import { FileText, Upload } from 'lucide-react'
import { LIMITS } from '@shared/limits'
import { CV_TYPES, cvProblem } from '@shared/recruitment'
import { Field, TextInput } from '../../components/form'
import { Button } from '../../components/ui'

export interface CandidateForm { name: string; headline: string; location: string; email: string; phone: string; skills: string }

/** The details shared by the add and edit forms. */
export function CandidateFields({ form, onChange }: { form: CandidateForm; onChange: (changes: Partial<CandidateForm>) => void }) {
  const field = (k: keyof CandidateForm) => ({ value: form[k], onChange: (e: { target: { value: string } }) => onChange({ [k]: e.target.value }) })
  return (
    <>
      <Field label="Full name"><TextInput maxLength={LIMITS.name} {...field('name')} autoFocus placeholder="e.g. Thandeka Zulu" /></Field>
      <Field label="Headline"><TextInput maxLength={LIMITS.short} {...field('headline')} placeholder="e.g. Fitter & Turner" /></Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Email"><TextInput type="email" {...field('email')} placeholder="name@example.co.za" /></Field>
        <Field label="Phone"><TextInput type="tel" {...field('phone')} placeholder="+27 …" /></Field>
      </div>
      <Field label="Location"><TextInput maxLength={LIMITS.short} {...field('location')} placeholder="e.g. Durban" /></Field>
      <Field label="Skills (comma separated)"><TextInput {...field('skills')} maxLength={600} placeholder="PLC, fault finding, shift work" /></Field>
    </>
  )
}

/** Picks a CV file. Reports a problem instead when it isn't a PDF or Word file, or is too big. */
export function CvPicker({ label, fileName, onPick, onProblem }: {
  label: string
  fileName?: string
  onPick: (file: File) => void
  onProblem: (message: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex items-center gap-3">
      <Button onClick={() => input.current?.click()}><Upload size={15} /> {label}</Button>
      <input ref={input} type="file" accept={CV_TYPES.join(',')} hidden aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          const problem = cvProblem(file.name, file.size)
          if (problem) onProblem(problem)
          else onPick(file)
        }} />
      {fileName && <span className="min-w-0 flex items-center gap-1.5 text-[12.5px] text-[#3D3B37]"><FileText size={14} className="shrink-0" /><span className="truncate">{fileName}</span></span>}
    </div>
  )
}
