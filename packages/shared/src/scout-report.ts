// HR's reports: how the job post scout turns posts into clients.
// History before this week is seeded; this week comes from live state, so
// every call, handoff and dismissal shows up straight away.

import type { RecruitmentState } from './recruitment'
import { isOpen, randCompact, repOf, stageInfo } from './sales'
import { SIGNAL_SOURCES } from './scout'
import { SCOUT_DISMISS_HISTORY, SCOUT_FIRST_CONTACT_MINUTES, SCOUT_SOURCE_HISTORY, SCOUT_TREND, SCOUT_WON_VALUE_HISTORY } from './scout-data'
import type { Kpi, Lead, PipelineTrend, SignalSource } from './types'

export interface SourceRow { source: SignalSource; found: number; contacted: number; handed: number; won: number; handRate: number }
export interface HandoffRow { lead: Lead; stage: string; owner: string; value: string; open: boolean }

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

/** Leads that came from HR, newest first. */
export function hrHandoffs(state: RecruitmentState): Lead[] {
  return state.leads.filter((l) => l.source === 'HR handoff').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function scoutReport(state: RecruitmentState) {
  const live = state.signals
  const handoffs = hrHandoffs(state)
  const won = handoffs.filter((l) => l.stage === 'won')
  const lost = handoffs.filter((l) => l.stage === 'lost')
  const open = handoffs.filter(isOpen)

  const bySource: SourceRow[] = SIGNAL_SOURCES.map((source) => {
    const h = SCOUT_SOURCE_HISTORY[source] ?? { found: 0, contacted: 0, handed: 0, won: 0 }
    const mine = live.filter((s) => s.source === source)
    const found = h.found + mine.length
    const contacted = h.contacted + mine.filter((s) => s.status === 'contacted' || s.status === 'handed').length
    const handed = h.handed + mine.filter((s) => s.status === 'handed').length
    const wonHere = h.won + mine.filter((s) => s.leadId && won.some((l) => l.id === s.leadId)).length
    return { source, found, contacted, handed, won: wonHere, handRate: pct(handed, found) }
  }).sort((a, b) => b.handed - a.handed || b.found - a.found)

  const totals = bySource.reduce((t, r) => ({ found: t.found + r.found, contacted: t.contacted + r.contacted, handed: t.handed + r.handed, won: t.won + r.won }),
    { found: 0, contacted: 0, handed: 0, won: 0 })

  const sectors = new Map<string, { sector: string; posts: number; handed: number; people: number }>()
  for (const s of live) {
    const row = sectors.get(s.sector) ?? { sector: s.sector, posts: 0, handed: 0, people: 0 }
    row.posts += 1
    row.people += s.headcount
    if (s.status === 'handed') row.handed += 1
    sectors.set(s.sector, row)
  }

  const reasons = { ...SCOUT_DISMISS_HISTORY }
  for (const s of live) if (s.status === 'dismissed' && s.dismissReason) {
    const key = Object.keys(reasons).find((r) => s.dismissReason!.startsWith(r)) ?? s.dismissReason
    reasons[key] = (reasons[key] ?? 0) + 1
  }

  return {
    totals,
    contactRate: pct(totals.contacted, totals.found),
    handRate: pct(totals.handed, totals.found),
    winRate: pct(won.length, won.length + lost.length),
    /** Fees won from HR leads, history included. */
    feesWon: SCOUT_WON_VALUE_HISTORY + won.reduce((n, l) => n + l.value, 0),
    firstContactMinutes: SCOUT_FIRST_CONTACT_MINUTES,
    bySource,
    bySector: [...sectors.values()].sort((a, b) => b.people - a.people),
    dismissReasons: Object.entries(reasons).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    handoffs: handoffs.map((l): HandoffRow => ({ lead: l, stage: stageInfo(l.stage).label, owner: repOf(l.ownerId)?.name ?? 'Unassigned', value: randCompact(l.value), open: isOpen(l) })),
    openValue: open.reduce((n, l) => n + l.value, 0),
    wonValue: won.reduce((n, l) => n + l.value, 0),
    openCount: open.length,
    wonCount: won.length,
  }
}

export type ScoutReport = ReturnType<typeof scoutReport>

/** Weekly trend for the chart: the last 8 full weeks. The current week is left out until it ends, so a part-week doesn't read as a drop. */
export function scoutTrend(): PipelineTrend {
  return SCOUT_TREND
}

export function scoutReportKpis(r: ScoutReport): Kpi[] {
  return [
    { id: 'found', label: 'Posts found', value: String(r.totals.found), note: 'Last 8 weeks and this week', tone: 'blue', trend: SCOUT_TREND.series[0]!.values.slice(-6) },
    { id: 'contacted', label: 'Contacted', value: `${r.contactRate}%`, note: `First contact in ${r.firstContactMinutes} min, typically`, tone: 'lavender' },
    { id: 'handed', label: 'Handed to Sales', value: String(r.totals.handed), note: `${r.handRate}% of posts found`, tone: 'teal' },
    { id: 'won', label: 'Became clients', value: String(r.totals.won), note: `${randCompact(r.feesWon)} in fees · ${randCompact(r.openValue)} still open`, tone: 'lime', badge: 'From HR leads' },
  ]
}
