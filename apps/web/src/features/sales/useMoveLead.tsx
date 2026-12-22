import { useState } from 'react'
import { reopenBlock, stageInfo, wonBlock } from '@shared/sales'
import type { Lead, LeadStage } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { newId, nowStamp } from '../../lib/id'
import { LeadStageDialog } from './LeadStageDialogs'

/**
 * Moves leads between stages from the board or the lead page. Winning, losing
 * and reopening ask first, and a win needs a signed SLA. Render `dialog` once.
 */
export function useMoveLead() {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [pending, setPending] = useState<{ lead: Lead; to: LeadStage } | null>(null)

  function apply(lead: Lead, stage: LeadStage, lostReason?: string) {
    dispatch({ type: 'moveLead', leadId: lead.id, stage, at: nowStamp(), byName: user.name, lostReason, clientId: newId('cl'), taskId: newId('t') })
    toast(stage === 'won' ? `${lead.company} won. Added to Clients, with a hand-over task for Recruitment`
      : stage === 'lost' ? `${lead.company} marked as lost` : `${lead.company} moved to ${stageInfo(stage).label}`)
    setPending(null)
  }

  function move(lead: Lead, to: LeadStage) {
    if (to === lead.stage) return
    const block = to === 'won' ? wonBlock(state, lead.id) : reopenBlock(state, lead.id)
    if (block) toast(block, 'warn')
    else if (to === 'won' || to === 'lost' || lead.stage === 'won') setPending({ lead, to })
    else apply(lead, to)
  }

  const dialog = pending && (
    <LeadStageDialog lead={pending.lead} to={pending.to} onClose={() => setPending(null)}
      onConfirm={(reason) => apply(pending.lead, pending.to, reason)} />
  )
  return { move, dialog }
}
