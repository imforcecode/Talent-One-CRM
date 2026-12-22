import { useState } from 'react'
import { RotateCcw, Trophy, X } from 'lucide-react'
import { rand } from '@shared/insights'
import { stageInfo } from '@shared/sales'
import type { Lead, LeadStage } from '@shared/types'
import { Dialog } from '../../components/Dialog'
import { Field, TextInput } from '../../components/form'
import { Button, Pill } from '../../components/ui'

const LOST_REASONS = ['Went with another agency', 'Hiring in-house', 'No budget', 'Roles put on hold', 'No response']

/** Asks before a lead is won, lost or reopened. */
export function LeadStageDialog({ lead, to, onClose, onConfirm }: {
  lead: Lead
  to: LeadStage
  onClose: () => void
  onConfirm: (lostReason?: string) => void
}) {
  if (to === 'lost') return <LostDialog lead={lead} onClose={onClose} onSave={onConfirm} />
  if (to === 'won') {
    return (
      <Dialog title={`Mark ${lead.company} as won?`} onClose={onClose}
        footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onConfirm()}><Trophy size={15} /> Mark won</Button></>}>
        <p className="text-[13.5px] text-[#3D3B37]">The SLA is signed. {lead.company} becomes a client, with an expected fee of {rand(lead.value)}, and you get a task to hand it over to Recruitment.</p>
      </Dialog>
    )
  }
  return (
    <Dialog title={`Reopen ${lead.company}?`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onConfirm()}><RotateCcw size={15} /> Reopen</Button></>}>
      <p className="text-[13.5px] text-[#3D3B37]">It goes back to {stageInfo(to).label}. The client record and hand-over task made when it was won are removed.</p>
    </Dialog>
  )
}

function LostDialog({ lead, onClose, onSave }: { lead: Lead; onClose: () => void; onSave: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return (
    <Dialog title={`Why was ${lead.company} lost?`} onClose={onClose}
      footer={<><Button onClick={onClose}><X size={15} /> Cancel</Button><Button variant="primary" onClick={() => onSave(reason)} disabled={!reason.trim()}>Mark as lost</Button></>}>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {LOST_REASONS.map((r) => <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)}><Pill tone={reason === r ? 'blue' : 'neutral'}>{r}</Pill></button>)}
      </div>
      <Field label="Reason"><TextInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="So the team can learn from it" /></Field>
    </Dialog>
  )
}
