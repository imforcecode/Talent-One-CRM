// Management: the whole team's sales and HR numbers. No candidates or CVs:
// those stay with Recruitment.

import type { Kpi } from './types'
import type { RecruitmentState } from './recruitment'
import { MONTH_GOAL, QUARTER_TARGET, isOpen, overdue, randCompact, weighted } from './sales'
import { scoutStats } from './scout'
import { slaInbox } from './sla'

export function teamSummary(state: RecruitmentState, today: string, me: string) {
  const open = state.leads.filter(isOpen)
  const month = today.slice(0, 7)
  const won = state.leads.filter((l) => l.stage === 'won' && l.closedAt?.startsWith(month))
  const scout = scoutStats(state, today)
  return {
    openCount: open.length,
    openValue: open.reduce((n, l) => n + l.value, 0),
    weighted: open.reduce((n, l) => n + weighted(l), 0),
    overdue: open.filter((l) => overdue(l, today)).length,
    wonCount: won.length,
    wonValue: won.reduce((n, l) => n + l.value, 0),
    approvals: slaInbox(state, 'management', me).length,
    hiring: scout.newCount,
    urgent: scout.urgent,
  }
}

export function managementKpis(state: RecruitmentState, today: string, me: string): Kpi[] {
  const s = teamSummary(state, today, me)
  return [
    { id: 'pipeline', label: 'Team pipeline', value: randCompact(s.openValue), note: `${s.openCount} open leads · ${randCompact(s.weighted)} weighted`, tone: 'blue', badge: `Q1 ${randCompact(QUARTER_TARGET)}` },
    { id: 'won', label: 'Won this month', value: randCompact(s.wonValue), note: `${s.wonCount} ${s.wonCount === 1 ? 'client' : 'clients'} signed`, tone: 'teal', badge: `Goal ${randCompact(MONTH_GOAL)}`, progress: Math.min(100, Math.round((s.wonValue / MONTH_GOAL) * 100)) },
    { id: 'approvals', label: 'Waiting for you', value: String(s.approvals), note: s.approvals === 1 ? 'SLA proposal to approve' : 'SLA proposals to approve', tone: 'lavender', badge: s.approvals ? 'Approve' : undefined },
    { id: 'hiring', label: 'Companies hiring', value: String(s.hiring), note: s.overdue ? `${s.overdue} lead ${s.overdue === 1 ? 'follow-up' : 'follow-ups'} overdue` : 'No follow-ups overdue', tone: 'lime', badge: s.urgent ? `${s.urgent} urgent` : undefined },
  ]
}
