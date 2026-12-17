import { Text, View } from 'react-native'
import { TODAY } from '@shared/comms-data'
import { relativeDay } from '@shared/recruitment'
import { overdue, stageInfo } from '@shared/sales'
import { colors } from '@shared/theme'
import type { Lead, LeadStage } from '@shared/types'
import { Pill } from '../../components/ui'

export function StagePill({ stage }: { stage: LeadStage }) {
  const s = stageInfo(stage)
  return <Pill label={s.label} tone={s.tone} />
}

/** Company initials in a soft tile. */
export function CompanyTile({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
  return (
    <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: '#F1EFEB', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: Math.round(size * 0.32), fontWeight: '600', color: '#57554F' }}>{initials}</Text>
    </View>
  )
}

export function dueText(lead: Lead): string {
  if (!lead.nextDue) return ''
  if (overdue(lead, TODAY)) return `Overdue ${Math.round((Date.parse(TODAY) - Date.parse(lead.nextDue)) / 86_400_000)}d`
  return `${relativeDay(lead.nextDue, TODAY)}${lead.nextTime ? ` ${lead.nextTime}` : ''}`
}

/** "Send revised rates · Today" in red when due or overdue. */
export function NextStepLine({ lead }: { lead: Lead }) {
  if (lead.stage === 'lost') return <Text style={{ fontSize: 12, color: colors.textFaint }} numberOfLines={1}>Lost: {lead.lostReason}</Text>
  if (lead.stage === 'won') return <Text style={{ fontSize: 12, color: '#15803D' }} numberOfLines={1}>Won · {lead.nextStep || 'client'}</Text>
  if (!lead.nextStep) return <Text style={{ fontSize: 12, color: '#B45309' }}>No next step</Text>
  const urgent = !!lead.nextDue && lead.nextDue <= TODAY
  return (
    <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
      {lead.nextStep}{lead.nextDue ? <Text style={{ color: urgent ? '#B91C1C' : colors.textFaint }}> · {dueText(lead)}</Text> : null}
    </Text>
  )
}
