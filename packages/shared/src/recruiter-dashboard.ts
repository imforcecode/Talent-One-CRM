// Recruiter dashboard: sample data and the functions screens use to read it.
// Nothing here is real. When the API exists, replace the bodies of the
// exported functions and keep their signatures.

import { CANDIDATES, JOBS } from './recruitment-data'
import type {
  AgendaItem,
  Job,
  Kpi,
  LeaderboardEntry,
  MatchResult,
  PipelineStage,
  PipelineTrend,
  ReplyDraft,
  User,
} from './types'

export const RECRUITER: User = {
  id: 'u-sne',
  name: 'Sne Magubane',
  title: 'Senior Recruiter',
  initials: 'SM',
  role: 'recruitment',
  color: '#1D4ED8',
}

const KPIS: Kpi[] = [
  { id: 'cvs', label: 'New CVs This Week', value: '48', note: 'Auto-screened by AI', tone: 'blue', badge: '+12%', trend: [22, 30, 27, 38, 35, 48] },
  { id: 'mail', label: 'Unread Mail', value: '7', note: '3 replies drafted', tone: 'lime', badge: 'Priority' },
  { id: 'shortlists', label: 'Shortlists', value: '2', note: 'Awaiting feedback', tone: 'lavender', badge: 'Client' },
  { id: 'placements', label: 'Placements', value: '5', tone: 'teal', badge: 'Goal 8', progress: 62 },
]

const AGENDA: AgendaItem[] = [
  { id: 'a1', time: '09:30', kind: 'call', title: 'Screening call', with: 'Sipho Mthembu', status: { label: 'Done', tone: 'green' } },
  { id: 'a2', time: '11:00', kind: 'interview', title: 'Interview', with: 'Ayesha Pillay', where: 'Microsoft Teams', status: { label: 'In 40 min', tone: 'amber' } },
  { id: 'a3', time: '14:30', kind: 'review', title: 'Shortlist review', with: 'Hilton Engineering' },
  { id: 'a4', time: '16:00', kind: 'client', title: 'Client sync', with: 'Midlands Dairy Co.', status: { label: 'Brief ready', tone: 'blue' } },
]

const REPLIES: ReplyDraft[] = [
  {
    id: 'r1',
    from: 'Midlands Dairy Co.',
    subject: 'Re: Shortlist · Maintenance Electrician',
    received: '08:12',
    preview: 'Thanks for the shortlist. Can we meet Sipho and Lethabo on Thursday?',
    draft: 'Hi Thandi,\n\nThursday works. I have pencilled in Sipho at 09:00 and Lethabo at 10:30 on site in Howick. I will send calendar invites once you confirm.\n\nKind regards,\nSne',
  },
  {
    id: 'r2',
    from: 'Priya Naidoo',
    subject: 'Updated CV attached',
    received: 'Yesterday',
    preview: 'Hi Sne, here is my updated CV with the SCADA certification.',
    draft: 'Hi Priya,\n\nThank you, your updated CV is on file and matched against two open technician roles. I will call you tomorrow morning with next steps.\n\nKind regards,\nSne',
  },
  {
    id: 'r3',
    from: 'Hilton Engineering',
    subject: 'Interview times for next week',
    received: 'Yesterday',
    preview: 'Could you send three interview slots for the instrument technician role?',
    draft: 'Hi Mark,\n\nHere are three slots for next week: Tuesday 10:00, Wednesday 14:00 and Thursday 09:30. Priya Naidoo is available for all of them.\n\nKind regards,\nSne',
  },
]

const PIPELINE: PipelineStage[] = [
  { id: 'sourced', label: 'Sourced', count: 31, color: '#9C9991' },
  { id: 'screened', label: 'AI screened', count: 14, color: '#4F46E5' },
  { id: 'interview', label: 'Interview', count: 6, color: '#B45309' },
  { id: 'submitted', label: 'With client', count: 5, color: '#6D28D9' },
  { id: 'placed', label: 'Placed', count: 5, color: '#15803D' },
]

// Weekly counts per stage for the last 8 weeks. Colours follow the chart
// palette's fixed categorical order (blue, orange, aqua, yellow, magenta),
// checked for colour-blind separation; stage colours elsewhere are unchanged.
const PIPELINE_TREND: PipelineTrend = {
  weeks: ['26 Oct', '2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec', '14 Dec'],
  series: [
    { id: 'sourced', label: 'Sourced', color: '#257de0', values: [18, 22, 19, 26, 24, 29, 27, 31] },
    { id: 'screened', label: 'AI screened', color: '#f47230', values: [7, 9, 8, 11, 10, 12, 13, 14] },
    { id: 'interview', label: 'Interview', color: '#00b894', values: [3, 4, 6, 5, 4, 7, 5, 6] },
    { id: 'submitted', label: 'With client', color: '#f2a600', values: [2, 2, 3, 4, 3, 3, 4, 5] },
    { id: 'placed', label: 'Placed', color: '#ee7fac', values: [1, 0, 2, 1, 2, 3, 2, 5] },
  ],
}

const LEADERBOARD: LeaderboardEntry[] = [
  { id: 'l1', name: 'Sne Magubane', team: 'Recruitment', placements: 5, revenue: 'R 84,500' },
  { id: 'l2', name: 'Sibusiso Mkhize', team: 'Recruitment', placements: 4, revenue: 'R 61,900' },
  { id: 'l3', name: 'Grace Zulu', team: 'Recruitment', placements: 3, revenue: 'R 48,200' },
  { id: 'l4', name: 'Ayanda Khoza', team: 'Recruitment', placements: 2, revenue: 'R 31,700' },
]

// ---------------------------------------------------------------------------
// Read functions. Screens call these, never the arrays above.

export function getKpis(): Kpi[] {
  return KPIS
}

/** Open jobs, for the dashboard's talent search. */
export function getJobs(): Job[] {
  return JOBS.filter((j) => j.status === 'Open')
}

export function getAgenda(): AgendaItem[] {
  return AGENDA
}

export function getReplyDrafts(): ReplyDraft[] {
  return REPLIES
}

export function getPipeline(): PipelineStage[] {
  return PIPELINE
}

/** Weekly pipeline counts per stage, for the dashboard's line chart. */
export function getPipelineTrend(): PipelineTrend {
  return PIPELINE_TREND
}

export function getLeaderboard(): LeaderboardEntry[] {
  return LEADERBOARD
}

/** The next agenda item that isn't done yet. */
export function getNextUp(): AgendaItem | undefined {
  return AGENDA.find((a) => a.status?.label !== 'Done')
}

/**
 * Candidates ranked for a job. Extra words in `query` narrow the list to
 * candidates whose name, headline, location or skills mention every word.
 */
export function searchTalent(jobId: string, query = ''): MatchResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return CANDIDATES.filter((c) => {
    const haystack = [c.name, c.headline, c.location, ...c.skills].join(' ').toLowerCase()
    return words.every((w) => haystack.includes(w))
  })
    .map((c) => ({ candidate: c, fit: c.fit[jobId] ?? 0, why: c.why[jobId] ?? '' }))
    .sort((a, b) => b.fit - a.fit)
}

// ---------------------------------------------------------------------------
// Formatting helpers shared by every app.

export function greeting(now: Date = new Date()): string {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function longDate(now: Date = new Date()): string {
  return now.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export function firstName(user: User): string {
  return user.name.split(' ')[0]
}

/** Summary line under the greeting, e.g. "1 interview and 3 replies waiting today". */
export function daySummary(): string {
  const interviews = AGENDA.filter((a) => a.kind === 'interview' && a.status?.label !== 'Done').length
  const replies = REPLIES.length
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  return `${plural(interviews, 'interview', 'interviews')} and ${plural(replies, 'reply', 'replies')} waiting today`
}
