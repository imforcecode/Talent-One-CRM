import { TODAY } from '@shared/comms-data'
import { relativeDay } from '@shared/recruitment'
import { overdue } from '@shared/sales'
import type { Lead } from '@shared/types'

export function dueText(lead: Lead): string {
  if (!lead.nextDue) return ''
  if (overdue(lead, TODAY)) {
    const days = Math.round((Date.parse(TODAY) - Date.parse(lead.nextDue)) / 86_400_000)
    return `Overdue ${days}d`
  }
  return `${relativeDay(lead.nextDue, TODAY)}${lead.nextTime ? ` ${lead.nextTime}` : ''}`
}

export function dueTone(lead: Lead): string {
  if (overdue(lead, TODAY)) return 'text-[#B91C1C]'
  if (lead.nextDue === TODAY) return 'text-[#B91C1C]'
  return 'text-[#6B6862]'
}

/** "2026-12-16T10:45" → "Today 10:45" */
export function activityWhen(at: string): string {
  return `${relativeDay(at.slice(0, 10), TODAY)} ${at.slice(11, 16)}`
}
