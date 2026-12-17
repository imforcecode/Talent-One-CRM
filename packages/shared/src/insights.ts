// Smart Helpers and the team leaderboard. Sample numbers; nothing here is real.
// When the API exists, the helper stats come from the job queue and the
// leaderboard from placements and invoices.

import { TODAY } from './comms-data'
import type { RecruitmentState } from './recruitment'
import type { Candidate, Lead, Role } from './types'

// ---------------------------------------------------------------------------
// Smart Helpers

export type HelperId =
  | 'cv-screener' | 'reply-drafter' | 'shortlist-builder' | 'call-summariser' | 'scorecard-nudge' | 'consent-watcher'
  | 'lead-spotter' | 'follow-up-nudge' | 'proposal-drafter' | 'optout-watcher' | 'job-scout'

export interface Helper {
  id: HelperId
  name: string
  /** Icon name, mapped to an icon set by each app. */
  icon: 'file' | 'mail' | 'users' | 'phone' | 'star' | 'shield' | 'target' | 'clock'
  description: string
  /** Where "Open" goes, if anywhere. */
  path?: '/inbox' | '/calls' | '/interviews' | '/candidates' | '/leads' | '/campaigns' | '/hiring'
  lastRun: string
}

export const HELPERS: Helper[] = [
  { id: 'shortlist-builder', name: 'Shortlist builder', icon: 'users', lastRun: 'On demand', description: 'Picks the best people in your talent pool for a job and says why each one fits.' },
  { id: 'cv-screener', name: 'CV screener', icon: 'file', path: '/candidates', lastRun: '12 min ago', description: 'Reads new CVs, pulls out skills and experience, and scores them against every open job.' },
  { id: 'reply-drafter', name: 'Reply drafter', icon: 'mail', path: '/inbox', lastRun: '08:12', description: 'Drafts replies to client and candidate mail. Nothing is sent until you check it.' },
  { id: 'call-summariser', name: 'Call summariser', icon: 'phone', path: '/calls', lastRun: '09:45', description: 'Turns every recorded call into a transcript, a summary and follow-ups.' },
  { id: 'scorecard-nudge', name: 'Scorecard reminders', icon: 'star', path: '/interviews', lastRun: 'Daily 17:00', description: 'Reminds interviewers to fill in scorecards on the day of the interview.' },
  { id: 'consent-watcher', name: 'POPIA consent watcher', icon: 'shield', lastRun: 'Daily 06:00', description: 'Asks candidates to renew consent before it expires and blocks sharing anyone without it.' },
]

/** Watches the web and social media for companies posting jobs. HR and Sales. */
export const JOB_SCOUT: Helper = { id: 'job-scout', name: 'Job post scout', icon: 'target', path: '/hiring', lastRun: 'Every 10 min', description: 'Watches job boards, careers pages, news, LinkedIn, Facebook and X for companies hiring, and tells you at once: who to contact and what to say.' }

export const SALES_HELPERS: Helper[] = [
  JOB_SCOUT,
  { id: 'lead-spotter', name: 'Lead spotter', icon: 'target', path: '/leads', lastRun: '07:50', description: 'Searches new leads and the ones HR and managers hand over. Shows the phone number first, and drafts an email when there is none.' },
  { id: 'reply-drafter', name: 'Reply drafter', icon: 'mail', path: '/inbox', lastRun: '08:40', description: 'Drafts replies to client and lead mail. Nothing is sent until you check it.' },
  { id: 'call-summariser', name: 'Call summariser', icon: 'phone', path: '/calls', lastRun: '10:58', description: 'Turns every recorded call into a transcript, a summary and follow-ups, and adds it to the lead.' },
  { id: 'follow-up-nudge', name: 'Follow-up reminders', icon: 'clock', path: '/leads', lastRun: 'Daily 07:00', description: 'Reminds you about next steps that are due, and leads that have none.' },
  { id: 'proposal-drafter', name: 'Proposal drafter', icon: 'file', lastRun: 'On demand', description: 'Turns a qualified lead into a first-draft proposal with our rates and guarantee terms.' },
  { id: 'optout-watcher', name: 'POPIA opt-out watcher', icon: 'shield', path: '/campaigns', lastRun: 'Daily 06:00', description: 'Leaves out anyone who opted out of marketing email, and adds an unsubscribe line to every campaign.' },
]

/** The helpers each department sees. */
export const HR_HELPERS: Helper[] = [
  JOB_SCOUT,
  { id: 'reply-drafter', name: 'Reply drafter', icon: 'mail', path: '/inbox', lastRun: '07:45', description: 'Drafts replies to companies that answer your outreach. Nothing is sent until you check it.' },
  { id: 'follow-up-nudge', name: 'Follow-up reminders', icon: 'clock', path: '/hiring', lastRun: 'Daily 07:00', description: 'Reminds you about companies you contacted but haven’t handed to Sales.' },
  { id: 'optout-watcher', name: 'POPIA opt-out watcher', icon: 'shield', lastRun: 'Daily 06:00', description: 'Removes anyone who asked not to be contacted, and keeps only public business contact details.' },
]

/** IT Admin: no candidate or sales helpers, just the shared ones. */
export const IT_HELPERS: Helper[] = [
  { id: 'reply-drafter', name: 'Reply drafter', icon: 'mail', path: '/inbox', lastRun: '08:05', description: 'Drafts replies to your mail. Nothing is sent until you check it.' },
  { id: 'call-summariser', name: 'Call summariser', icon: 'phone', path: '/calls', lastRun: 'Yesterday', description: 'Turns every recorded call into a transcript, a summary and follow-ups.' },
]

export function helpersFor(role: Role): Helper[] {
  if (role === 'hr') return HR_HELPERS
  if (role === 'it_admin') return IT_HELPERS
  return role === 'recruitment' ? HELPERS : SALES_HELPERS
}

export const ALL_HELPERS: Helper[] = [...HELPERS, ...SALES_HELPERS, ...HR_HELPERS, ...IT_HELPERS].filter((h, i, all) => all.findIndex((x) => x.id === h.id) === i)

export const initialHelpersOn: Record<HelperId, boolean> = {
  'lead-spotter': true,
  'job-scout': true,
  'follow-up-nudge': true,
  'proposal-drafter': true,
  'optout-watcher': true,
  'shortlist-builder': true,
  'cv-screener': true,
  'reply-drafter': true,
  'call-summariser': true,
  'scorecard-nudge': true,
  'consent-watcher': true,
}

/** One line of live numbers for each helper card. */
export function helperStat(state: RecruitmentState, id: HelperId): string {
  switch (id) {
    case 'shortlist-builder': return `${state.jobs.filter((j) => j.status === 'Open').length} open jobs to build for`
    case 'cv-screener': return '48 CVs screened this week'
    case 'reply-drafter': {
      const n = state.messages.filter((m) => m.folder === 'inbox' && m.draft).length
      return n === 0 ? 'No drafts waiting' : `${n} ${n === 1 ? 'draft' : 'drafts'} waiting for you`
    }
    case 'call-summariser': return `${state.calls.filter((c) => c.summary).length} calls summarised`
    case 'scorecard-nudge': {
      const n = state.interviews.filter((i) => i.status === 'Scheduled').length
      return `${n} upcoming ${n === 1 ? 'interview' : 'interviews'} to follow up`
    }
    case 'consent-watcher': return `${state.candidates.length} candidates, none expiring this month`
    case 'lead-spotter': {
      const n = state.leads.filter((l) => l.ownerId === state.userId && l.stage === 'new').length
      return `${n} new ${n === 1 ? 'lead' : 'leads'} to work`
    }
    case 'follow-up-nudge': {
      const n = state.leads.filter((l) => l.ownerId === state.userId && l.stage !== 'won' && l.stage !== 'lost' && l.nextDue && l.nextDue <= TODAY).length
      return n === 0 ? 'Nothing due' : `${n} follow-${n === 1 ? 'up' : 'ups'} due`
    }
    case 'proposal-drafter': {
      const n = state.leads.filter((l) => l.ownerId === state.userId && l.stage === 'qualified').length
      return `${n} qualified ${n === 1 ? 'lead' : 'leads'} ready for a proposal`
    }
    case 'optout-watcher': return '2 contacts opted out, left out of campaigns'
    case 'job-scout': {
      const n = state.signals.filter((x) => x.status === 'new').length
      return n === 0 ? 'Nothing new' : `${n} ${n === 1 ? 'company' : 'companies'} hiring to contact`
    }
  }
}

export const HELPER_LOG = [
  { id: 'h1', helper: 'CV screener', text: 'Screened 6 new CVs. 2 scored over 80% for JOB-0421.', when: '12 min ago' },
  { id: 'h2', helper: 'Call summariser', text: 'Summarised your call with Sipho Mthembu.', when: '09:45' },
  { id: 'h3', helper: 'Reply drafter', text: 'Drafted a reply to Thandi Dlamini at Midlands Dairy Co.', when: '08:12' },
  { id: 'h4', helper: 'POPIA consent watcher', text: 'Sent a consent request to Ayanda Phiri.', when: 'Yesterday' },
  { id: 'h5', helper: 'Scorecard reminders', text: 'Reminded you to score Bongani Khumalo.', when: '8 Dec' },
]

export const SALES_HELPER_LOG = [
  { id: 's1', helper: 'Lead spotter', text: 'Picked up 2 leads handed over by Naledi Khumalo.', when: '07:50' },
  { id: 's2', helper: 'Call summariser', text: 'Summarised your call with Derrick van Wyk and added it to Karoo Freightlines.', when: '10:58' },
  { id: 's3', helper: 'Reply drafter', text: 'Drafted a reply to Zanele Khumalo at Highveld Forge Works.', when: '08:40' },
  { id: 's4', helper: 'Follow-up reminders', text: 'Tugela Paper Mills follow-up is 2 days overdue.', when: '07:00' },
  { id: 's5', helper: 'POPIA opt-out watcher', text: 'Left 2 opted-out contacts out of "Q1 artisan availability".', when: '8 Dec' },
]

export const HR_HELPER_LOG = [
  { id: 'r1', helper: 'Job post scout', text: 'Ladysmith Rail Engineering reposted 5 diesel mechanic roles. Marked urgent.', when: '06:25' },
  { id: 'r2', helper: 'Job post scout', text: 'Found Bluff Marine Fabrication in the news: new dry-dock contract.', when: '06:02' },
  { id: 'r3', helper: 'Reply drafter', text: 'Drafted a reply to Grant Williams at Hibiscus Coast Resorts.', when: '07:45' },
  { id: 'r4', helper: 'POPIA opt-out watcher', text: 'Removed 1 contact who asked not to be contacted again.', when: 'Yesterday' },
]

export const IT_HELPER_LOG = [
  { id: 'i1', helper: 'Reply drafter', text: 'Drafted a reply to a password-reset request.', when: '08:05' },
  { id: 'i2', helper: 'Call summariser', text: 'Summarised your call with the Microsoft 365 partner.', when: 'Yesterday' },
]

export function helperLogFor(role: Role) {
  if (role === 'hr') return HR_HELPER_LOG
  if (role === 'it_admin') return IT_HELPER_LOG
  return role === 'recruitment' ? HELPER_LOG : SALES_HELPER_LOG
}

/**
 * Lead spotter: open leads matching the words typed, newest handoffs first.
 * Each result says whether to call (there's a number) or email (there isn't).
 */
export function spotLeads(leads: Lead[], query: string): (Lead & { reach: 'call' | 'email' })[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return leads
    .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
    .filter((l) => {
      const hay = [l.company, l.sector, l.city, l.contact.name, l.source, l.handedOverBy ?? '', l.roles].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w))
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((l) => ({ ...l, reach: l.contact.phone ? 'call' as const : 'email' as const }))
}

export interface ShortlistPick {
  candidate: Candidate
  fit: number
  why: string
}

/** Best people for a job who aren't already on it, strongest first. */
export function buildShortlist(state: RecruitmentState, jobId: string, size = 3): ShortlistPick[] {
  const onJob = new Set(state.applications.filter((a) => a.jobId === jobId).map((a) => a.candidateId))
  return state.candidates
    .filter((c) => !onJob.has(c.id) && c.status !== 'Placed' && c.status !== 'Not looking')
    .map((c) => ({ candidate: c, fit: c.fit[jobId] ?? 0, why: c.why[jobId] ?? c.skills.slice(0, 3).join(' · ') }))
    .filter((p) => p.fit >= 60)
    .sort((a, b) => b.fit - a.fit)
    .slice(0, size)
}

// ---------------------------------------------------------------------------
// Leaderboard

export const PERIODS = ['December', 'This quarter', '2026'] as const
export type Period = (typeof PERIODS)[number]

interface PeriodStats {
  placements: number
  interviews: number
  submissions: number
  /** Rand, before VAT */
  revenue: number
  goal: number
}

export interface TeamMember {
  id: string
  name: string
  initials: string
  color: string
  stats: Record<Period, PeriodStats>
}

const TEAM: TeamMember[] = [
  { id: 'u-sne', name: 'Sne Magubane', initials: 'SM', color: '#1D4ED8', stats: {
    December: { placements: 5, interviews: 14, submissions: 9, revenue: 84500, goal: 8 },
    'This quarter': { placements: 13, interviews: 41, submissions: 27, revenue: 219800, goal: 20 },
    2026: { placements: 46, interviews: 152, submissions: 98, revenue: 781300, goal: 70 },
  } },
  { id: 'u-sibu', name: 'Sibusiso Mkhize', initials: 'SM', color: '#0F766E', stats: {
    December: { placements: 4, interviews: 11, submissions: 8, revenue: 61900, goal: 8 },
    'This quarter': { placements: 14, interviews: 38, submissions: 25, revenue: 228400, goal: 20 },
    2026: { placements: 49, interviews: 160, submissions: 104, revenue: 812600, goal: 70 },
  } },
  { id: 'u-grace', name: 'Grace Zulu', initials: 'GZ', color: '#7C3AED', stats: {
    December: { placements: 3, interviews: 9, submissions: 6, revenue: 48200, goal: 6 },
    'This quarter': { placements: 9, interviews: 30, submissions: 19, revenue: 151700, goal: 16 },
    2026: { placements: 35, interviews: 121, submissions: 80, revenue: 598900, goal: 55 },
  } },
  { id: 'u-ayanda', name: 'Ayanda Khoza', initials: 'AK', color: '#B45309', stats: {
    December: { placements: 2, interviews: 8, submissions: 5, revenue: 31700, goal: 6 },
    'This quarter': { placements: 8, interviews: 27, submissions: 17, revenue: 129300, goal: 16 },
    2026: { placements: 29, interviews: 109, submissions: 71, revenue: 466200, goal: 55 },
  } },
  { id: 'u-lindiwe', name: 'Lindiwe Ndlovu', initials: 'LN', color: '#BE185D', stats: {
    December: { placements: 1, interviews: 6, submissions: 4, revenue: 18900, goal: 4 },
    'This quarter': { placements: 5, interviews: 19, submissions: 12, revenue: 82600, goal: 12 },
    2026: { placements: 12, interviews: 58, submissions: 37, revenue: 201400, goal: 30 },
  } },
]

export interface Ranked extends PeriodStats {
  rank: number
  member: TeamMember
  /** 0–100 of goal reached */
  goalPct: number
}

/** The team for a period, highest revenue first. */
export function leaderboard(period: Period): Ranked[] {
  return TEAM
    .map((member) => ({ member, ...member.stats[period] }))
    .sort((a, b) => b.revenue - a.revenue || b.placements - a.placements)
    .map((r, i) => ({ ...r, rank: i + 1, goalPct: Math.min(100, Math.round((r.placements / r.goal) * 100)) }))
}

export function teamTotals(period: Period) {
  const rows = leaderboard(period)
  return {
    placements: rows.reduce((n, r) => n + r.placements, 0),
    interviews: rows.reduce((n, r) => n + r.interviews, 0),
    revenue: rows.reduce((n, r) => n + r.revenue, 0),
  }
}

/** 84500 → "R 84,500" */
export function rand(n: number): string {
  return `R ${Math.round(n).toLocaleString('en-US')}`
}

/** 84500 → "R 84.5k" */
export function randShort(n: number): string {
  return n >= 1_000_000 ? `R ${(n / 1_000_000).toFixed(2)}m` : `R ${(n / 1000).toFixed(1)}k`
}
