// Recruiter dashboard: sample data and the functions screens use to read it.
// Nothing here is real. When the API exists, replace the bodies of the
// exported functions and keep their signatures.

import { TODAY } from './comms-data'
import { searchItems } from './text-match'
import type {
  Candidate,
  Kpi,
  LeaderboardEntry,
  MatchResult,
  PipelineStage,
  PipelineTrend,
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

// Mail and shortlists are counted live in recruiter-day.ts.
const KPIS: Kpi[] = [
  { id: 'cvs', label: 'New CVs This Week', value: '48', note: 'Auto-screened by AI', tone: 'blue', badge: '+12%', trend: [22, 30, 27, 38, 35, 48] },
  { id: 'mail', label: 'Unread Mail', value: '0', tone: 'lime', badge: 'Priority' },
  { id: 'shortlists', label: 'Shortlists', value: '0', note: 'Awaiting feedback', tone: 'lavender', badge: 'Client' },
  { id: 'placements', label: 'Placements', value: '5', tone: 'teal', badge: 'Goal 8', progress: 62 },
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

/**
 * Candidates ranked for a job. Extra words in `query` narrow the list to
 * candidates whose name, headline, location or skills mention every word.
 */
export function searchTalent(candidates: Candidate[], jobId: string, query = ''): MatchResult[] {
  return searchItems(candidates, query, (c) => [c.name, c.headline, c.location, ...c.skills])
    .map((c) => ({ candidate: c, fit: c.fit[jobId] ?? 0, why: c.why[jobId] ?? 'Not scored for this job yet' }))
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

/** "Wednesday, 16 December 2026". Uses the CRM's own "today", so it agrees with the calendar. */
export function longDate(iso: string = TODAY): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function firstName(user: User): string {
  return user.name.split(' ')[0]
}
