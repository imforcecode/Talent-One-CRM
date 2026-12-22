// The recruiter's day, worked out from the CRM's own records, so the
// dashboard always agrees with the inbox, the calendar and the board.

import { TODAY } from './comms-data'
import { getKpis } from './recruiter-dashboard'
import { eventsOn, replyDrafts, unreadCount, type RecruitmentState } from './recruitment'
import type { AgendaItem, AgendaKind, CalendarEvent, Kpi } from './types'

const KIND: Record<CalendarEvent['kind'], AgendaKind> = { call: 'call', interview: 'interview', review: 'review', client: 'client', admin: 'review' }

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const clockNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

/** KPI cards, with mail and shortlists counted live. */
export function recruiterKpis(state: RecruitmentState): Kpi[] {
  const drafts = replyDrafts(state, TODAY).length
  const live: Record<string, Partial<Kpi>> = {
    mail: { value: String(unreadCount(state)), note: `${drafts} ${drafts === 1 ? 'reply' : 'replies'} drafted` },
    shortlists: { value: String(state.applications.filter((a) => a.stage === 'submitted').length) },
  }
  return getKpis().map((k) => ({ ...k, ...live[k.id] }))
}

/** Today's calendar entries, in order. `now` is minutes since midnight. */
export function agendaToday(state: RecruitmentState, now = clockNow()): AgendaItem[] {
  return eventsOn(state, TODAY).map((e) => {
    const wait = minutes(e.start) - now
    return {
      id: e.id, time: e.start, kind: KIND[e.kind], title: e.kind === 'interview' ? 'Interview' : e.title, with: e.with, where: e.where,
      status: minutes(e.end) <= now ? { label: 'Done', tone: 'green' }
        : wait <= 0 ? { label: 'Now', tone: 'blue' }
          : wait <= 60 ? { label: `In ${wait} min`, tone: 'amber' } : undefined,
    }
  })
}

/** Summary line under the greeting, e.g. "1 interview and 3 replies waiting today". */
export function daySummary(state: RecruitmentState, now = clockNow()): string {
  const interviews = agendaToday(state, now).filter((a) => a.kind === 'interview' && a.status?.label !== 'Done').length
  const replies = replyDrafts(state, TODAY).length
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  return `${plural(interviews, 'interview', 'interviews')} and ${plural(replies, 'reply', 'replies')} waiting today`
}
