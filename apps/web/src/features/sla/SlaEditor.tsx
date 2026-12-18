import { useState } from 'react'
import { AlertTriangle, Save } from 'lucide-react'
import { randCompact } from '@shared/sales'
import { defaultTerms, estimatedFees, policyFlags, termErrors, type SlaProposal, type SlaTerms } from '@shared/sla'
import type { Lead } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

export function SlaEditor({ lead, proposal, onClose }: { lead: Lead; proposal?: SlaProposal; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [t, setT] = useState<SlaTerms>(proposal?.terms ?? defaultTerms(lead))
  const num = (k: keyof SlaTerms) => (e: React.ChangeEvent<HTMLInputElement>) => setT({ ...t, [k]: Number(e.target.value) })
  const errors = termErrors(t)
  const flags = policyFlags(t)
  const reopens = proposal && (proposal.status === 'approved' || proposal.status === 'sent' || proposal.status === 'declined')

  function save() {
    dispatch({ type: 'saveProposal', id: proposal?.id ?? newId('sla'), leadId: lead.id, terms: t, at: nowStamp(), by: user.role, byName: user.name })
    toast(proposal ? 'Terms saved. Send them for approval when ready.' : 'Draft saved. Send it for approval when ready.')
    onClose()
  }

  return (
    <Dialog title={`${proposal ? 'Edit' : 'Draft'} SLA proposal: ${lead.company}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={errors.length > 0}><Save size={15} /> Save draft</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><Field label="Roles"><TextInput value={t.roles} onChange={(e) => setT({ ...t, roles: e.target.value })} /></Field></div>
        <Field label="Hires"><TextInput type="number" min={1} value={t.headcount} onChange={num('headcount')} /></Field>
        <Field label="Average salary (R a year)"><TextInput type="number" min={1} step={10000} value={t.avgSalary} onChange={num('avgSalary')} /></Field>
        <Field label="Fee (% of first-year salary)"><TextInput type="number" min={1} max={35} step={0.5} value={t.feePct} onChange={num('feePct')} /></Field>
        <Field label="Replacement guarantee (days)"><TextInput type="number" min={0} value={t.guaranteeDays} onChange={num('guaranteeDays')} /></Field>
        <Field label="Payment terms (days)"><TextInput type="number" min={7} value={t.paymentDays} onChange={num('paymentDays')} /></Field>
        <Field label="Shortlist within (working days)"><TextInput type="number" min={1} value={t.shortlistDays} onChange={num('shortlistDays')} /></Field>
        <Field label="Exclusive search (days, 0 = no)"><TextInput type="number" min={0} value={t.exclusiveDays} onChange={num('exclusiveDays')} /></Field>
        <div className="col-span-2">
          <Field label="Notes for the client (optional)">
            <textarea value={t.notes} onChange={(e) => setT({ ...t, notes: e.target.value })} rows={2} maxLength={LIMITS.note}
              className="w-full rounded-xl border border-[#E3E0DA] px-3 py-2 text-[13px] outline-none focus:border-[#141413]" />
          </Field>
        </div>
      </div>
      <p className="mt-3 text-[13px]">Estimated fees: <b>{randCompact(estimatedFees(t))}</b>, paid only when someone starts.</p>
      {errors.length > 0 && <p className="mt-2 text-[12.5px] text-[#B91C1C]">{errors.join('. ')}.</p>}
      {flags.length > 0 && <p className="mt-2 flex items-start gap-2 text-[12.5px] text-[#9A3412]"><AlertTriangle size={14} className="mt-0.5 shrink-0" /> {flags.join(', ')}: a manager has to approve this, not HR.</p>}
      {reopens && <p className="mt-2 text-[12.5px] text-[#686661]">Saving makes version {proposal!.version + 1}, which needs approval again.</p>}
    </Dialog>
  )
}
