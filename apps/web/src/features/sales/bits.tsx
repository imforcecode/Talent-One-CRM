import { Flame } from 'lucide-react'
import { repOf, stageInfo } from '@shared/sales'
import type { Lead, LeadStage } from '@shared/types'
import { dueText, dueTone } from './format'
import { Avatar, Pill } from '../../components/ui'

export function StagePill({ stage }: { stage: LeadStage }) {
  const s = stageInfo(stage)
  return <Pill tone={s.tone}>{s.label}</Pill>
}

export function OwnerAvatar({ ownerId, size = 28 }: { ownerId: string; size?: number }) {
  const rep = repOf(ownerId)
  if (!rep) return <span className="text-[12px] text-[#6B6862]">Unassigned</span>
  return <span title={rep.name}><Avatar initials={rep.initials} color={rep.color} size={size} /></span>
}

/** Company initials in a soft tile, like the production sample. */
export function CompanyTile({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
  return (
    <span className="grid place-items-center rounded-xl bg-[#F1EFEB] text-[#57554F] font-semibold shrink-0"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.32) }} aria-hidden>
      {initials}
    </span>
  )
}

/** "Send revised rates" with "Today", "Overdue 2d" or the date under it. */
export function NextStep({ lead }: { lead: Lead }) {
  if (lead.stage === 'won') return <div><div className="text-[13px]">{lead.nextStep || 'Won'}</div><div className="text-[12px] text-[#6B6862]">Done</div></div>
  if (lead.stage === 'lost') return <div className="text-[12.5px] text-[#6B6862]">{lead.lostReason}</div>
  if (!lead.nextStep) return <div className="text-[12.5px] text-[#B45309]">No next step</div>
  return (
    <div>
      <div className="text-[13px]">{lead.nextStep}</div>
      {lead.nextDue && <div className={`text-[12px] ${dueTone(lead)}`}>{dueText(lead)}</div>}
    </div>
  )
}

export function HotBadge() {
  return <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#C2410C]" title="Hot lead"><Flame size={12} /> Hot</span>
}

