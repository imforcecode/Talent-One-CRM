import { useState } from 'react'
import { AlertTriangle, Check, FileSignature, MessageSquareWarning, Pencil, Send, ThumbsDown, ThumbsUp } from 'lucide-react'
import { can } from '@shared/permissions'
import { relativeDay } from '@shared/recruitment'
import { randCompact } from '@shared/sales'
import { TODAY } from '@shared/comms-data'
import {
  SLA_STATUS_LABEL, SLA_STATUS_TONE, approvalBlock, estimatedFees, policyFlags, proposalFor, slaEmail, type SlaProposal,
} from '@shared/sla'
import type { Lead } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { SlaEditor } from './SlaEditor'
import { LIMITS } from '@shared/limits'

/** The lead's SLA proposal: draft, approval, sending and the client's answer, all in one card. */
export function SlaCard({ lead }: { lead: Lead }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const p = proposalFor(state, lead.id)
  const canCreate = can(user.role, 'sla.create')
  const [editing, setEditing] = useState(false)
  const [reviewing, setReviewing] = useState<'approve' | 'changes' | null>(null)
  const [sending, setSending] = useState(false)
  const act = { at: nowStamp(), by: user.role, byName: user.name }

  if (!p && !canCreate) return null
  const flags = p ? policyFlags(p.terms) : []
  const block = p ? approvalBlock(p, user.role, user.name) : 'none'

  return (
    <Card>
      <CardHeader title="SLA proposal" icon={<FileSignature size={15} className="text-[#6D3FD6]" />}
        action={p && <Pill tone={SLA_STATUS_TONE[p.status]}>{SLA_STATUS_LABEL[p.status]}{p.version > 1 ? ` · v${p.version}` : ''}</Pill>} />
      <div className="px-5 pb-5 text-[13px]">
        {!p ? (
          <div className="flex items-center gap-3">
            <p className="flex-1 text-[#686661]">No proposal yet. HR or a manager approves the terms before the client sees them.</p>
            <Button variant="primary" onClick={() => setEditing(true)}><Pencil size={15} /> Draft SLA</Button>
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
              <Term label="Fee" value={`${p.terms.feePct}% of salary`} warn={p.terms.feePct < 15} />
              <Term label="Hires" value={`${p.terms.headcount} · ${p.terms.roles}`} />
              <Term label="Estimated fees" value={randCompact(estimatedFees(p.terms))} />
              <Term label="Guarantee" value={`${p.terms.guaranteeDays} days`} warn={p.terms.guaranteeDays > 90} />
              <Term label="Payment" value={`${p.terms.paymentDays} days`} warn={p.terms.paymentDays > 30} />
              <Term label="Shortlist" value={`${p.terms.shortlistDays} working days`} />
              <Term label="Exclusive" value={p.terms.exclusiveDays ? `${p.terms.exclusiveDays} days` : 'No'} warn={p.terms.exclusiveDays > 60} />
            </dl>
            {p.terms.notes && <p className="mt-3 text-[#3D3B37]">{p.terms.notes}</p>}
            {flags.length > 0 && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#FFF7ED] text-[#9A3412] px-3 py-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" /> Outside the fee policy ({flags.join(', ').toLowerCase()}), so a manager has to approve it.</p>
            )}
            {p.status === 'changes' && p.reviewNote && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#FEF2F2] text-[#991B1B] px-3 py-2"><MessageSquareWarning size={14} className="mt-0.5 shrink-0" /> {p.reviewedBy}: {p.reviewNote}</p>
            )}

            <div className="flex flex-wrap gap-2 mt-4">
              {canCreate && (p.status === 'draft' || p.status === 'changes') && <>
                <Button onClick={() => setEditing(true)}><Pencil size={15} /> Edit</Button>
                <Button variant="primary" onClick={() => { dispatch({ type: 'submitProposal', id: p.id, ...act }); toast(flags.length ? 'Sent to a manager for approval' : 'Sent to HR and managers for approval') }}><Send size={15} /> Send for approval</Button>
              </>}
              {p.status === 'pending' && !block && <>
                <Button onClick={() => setReviewing('changes')}><ThumbsDown size={15} /> Ask for changes</Button>
                <Button variant="primary" onClick={() => setReviewing('approve')}><ThumbsUp size={15} /> Approve</Button>
              </>}
              {p.status === 'pending' && block && <p className="text-[12.5px] text-[#686661]">{p.createdBy === user.name || !can(user.role, 'sla.approve') ? `Waiting for ${flags.length ? 'a manager' : 'HR or a manager'} to approve.` : block}</p>}
              {canCreate && p.status === 'approved' && <>
                <Button onClick={() => setEditing(true)}><Pencil size={15} /> Change terms</Button>
                <Button variant="primary" onClick={() => setSending(true)} disabled={!lead.contact.email}><Send size={15} /> Send to {lead.contact.name.split(' ')[0] || 'client'}</Button>
              </>}
              {canCreate && p.status === 'sent' && <>
                <Button onClick={() => { dispatch({ type: 'closeProposal', id: p.id, outcome: 'declined', ...act }); toast('Marked as declined') }}>Declined</Button>
                <Button variant="primary" onClick={() => { dispatch({ type: 'closeProposal', id: p.id, outcome: 'accepted', ...act }); toast('Signed. You can mark the lead won.') }}><Check size={15} /> Client signed</Button>
              </>}
              {canCreate && (p.status === 'declined') && <Button onClick={() => setEditing(true)}><Pencil size={15} /> New version</Button>}
            </div>

            <ol className="mt-4 border-t border-[#F3F1ED] pt-3 space-y-1.5">
              {p.history.slice(0, 5).map((h, i) => (
                <li key={i} className="flex gap-2 text-[12px] text-[#686661]">
                  <span className="w-28 shrink-0 tabular-nums">{relativeDay(h.at.slice(0, 10), TODAY)} {h.at.slice(11, 16)}</span>
                  <span className="min-w-0"><b className="font-semibold text-[#3D3B37]">{h.by}</b> · {h.text}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      {editing && <SlaEditor lead={lead} proposal={p} onClose={() => setEditing(false)} />}
      {reviewing && p && <ReviewDialog p={p} decision={reviewing} onClose={() => setReviewing(null)} />}
      {sending && p && <SendDialog p={p} lead={lead} onClose={() => setSending(false)} />}
    </Card>
  )
}

function Term({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11.5px] text-[#8A877F]">{label}</dt>
      <dd className={`font-semibold truncate ${warn ? 'text-[#C2410C]' : ''}`} title={value}>{value}</dd>
    </div>
  )
}

function ReviewDialog({ p, decision, onClose }: { p: SlaProposal; decision: 'approve' | 'changes'; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [note, setNote] = useState('')
  const approve = decision === 'approve'
  const ok = approve || note.trim().length > 0
  return (
    <Dialog title={approve ? `Approve the SLA for ${p.company}` : `Ask for changes: ${p.company}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={() => {
        dispatch({ type: 'reviewProposal', id: p.id, decision, note, at: nowStamp(), by: user.role, byName: user.name })
        toast(approve ? `Approved. ${p.createdBy} can send it now.` : `Sent back to ${p.createdBy}`)
        onClose()
      }}>{approve ? <><ThumbsUp size={15} /> Approve</> : <><ThumbsDown size={15} /> Send back</>}</Button></>}>
      <p className="text-[13.5px]">{approve
        ? `${p.createdBy} can then email it to the client. ${p.terms.feePct}% fee, ${p.terms.guaranteeDays}-day guarantee, about ${randCompact(estimatedFees(p.terms))} in fees.`
        : `Tell ${p.createdBy} what to change. They'll fix it and send it again.`}</p>
      <label className="block mt-3 text-[12.5px] font-semibold text-[#3D3B37]">{approve ? 'Note (optional)' : 'What needs to change'}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={LIMITS.note} autoFocus={!approve}
          className="mt-1.5 w-full rounded-xl border border-[#E3E0DA] px-3 py-2 text-[13px] font-normal outline-none focus:border-[#141413]" />
      </label>
    </Dialog>
  )
}

function SendDialog({ p, lead, onClose }: { p: SlaProposal; lead: Lead; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const mail = slaEmail(p, lead, { name: user.name })
  return (
    <Dialog title={`Send the SLA to ${lead.contact.name}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => {
        dispatch({ type: 'sendProposal', id: p.id, mailId: newId('m'), at: nowStamp(), by: user.role, byName: user.name })
        toast(`SLA emailed to ${lead.contact.name}. A copy is in Sent.`)
        onClose()
      }}><Send size={15} /> Send email</Button></>}>
      <p className="text-[12.5px] text-[#686661]">To {lead.contact.name} &lt;{lead.contact.email}&gt; · with the signed-off document attached</p>
      <p className="text-[13.5px] font-semibold mt-3">{mail.subject}</p>
      <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] text-[#3D3B37] max-h-72 overflow-y-auto rounded-xl bg-[#FBFAF8] border border-[#ECEAE6] p-3">{mail.body}</pre>
    </Dialog>
  )
}
