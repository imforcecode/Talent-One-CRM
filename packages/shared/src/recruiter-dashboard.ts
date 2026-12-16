// Recruiter dashboard: sample data and the functions screens use to read it.
// Nothing here is real. When the API exists, replace the bodies of the
// exported functions and keep their signatures.

import type {
  AgendaItem,
  Candidate,
  Job,
  Kpi,
  LeaderboardEntry,
  MatchResult,
  PipelineStage,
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

const JOBS: Job[] = [
  {
    id: 'job-0412',
    code: 'JOB-0412',
    title: 'Senior Millwright',
    client: 'Midlands Dairy Co.',
    location: 'Howick, KZN',
    spec: 'Senior Millwright · Siemens S7 PLC · shift work · KZN Midlands · trade tested',
  },
  {
    id: 'job-0398',
    code: 'JOB-0398',
    title: 'Instrument Technician',
    client: 'Hilton Engineering',
    location: 'Durban, KZN',
    spec: 'Instrument Technician · calibration · SCADA · safety compliance · Durban',
  },
  {
    id: 'job-0421',
    code: 'JOB-0421',
    title: 'Maintenance Electrician',
    client: 'Coastal Packaging',
    location: 'Pinetown, KZN',
    spec: 'Maintenance Electrician · MV/LV · fault finding · shift ready · Pinetown',
  },
]

const CANDIDATES: Candidate[] = [
  {
    id: 'c-101',
    name: 'Sipho Mthembu',
    initials: 'SM',
    color: '#1D4ED8',
    headline: 'Senior Millwright & PLC',
    location: 'Pietermaritzburg',
    skills: ['Siemens S7', 'PLC', 'fault finding', 'gearboxes', 'trade tested', 'shift work'],
    yearsExperience: 8,
    fit: { 'job-0412': 97, 'job-0398': 71, 'job-0421': 82 },
    why: {
      'job-0412': 'Siemens S7 · 8 yrs plant maintenance',
      'job-0398': 'PLC experience, no calibration work',
      'job-0421': 'Strong fault finding, not an electrician',
    },
    phone: '+27 82 419 2210',
    email: 'sipho.m@example.co.za',
  },
  {
    id: 'c-102',
    name: 'Priya Naidoo',
    initials: 'PN',
    color: '#0F766E',
    headline: 'C&I Technician',
    location: 'Durban',
    skills: ['SCADA', 'calibration', 'safety compliance', 'instrumentation', 'PLC'],
    yearsExperience: 6,
    fit: { 'job-0412': 93, 'job-0398': 96, 'job-0421': 78 },
    why: {
      'job-0412': 'SCADA · calibration · safety compliance',
      'job-0398': 'Calibration and SCADA · 6 yrs C&I',
      'job-0421': 'Instrumentation background',
    },
    phone: '+27 83 552 8841',
    email: 'priya.naidoo@example.co.za',
  },
  {
    id: 'c-103',
    name: 'Lethabo Molefe',
    initials: 'LM',
    color: '#B45309',
    headline: 'Electrical Artisan',
    location: 'Howick',
    skills: ['MV/LV', 'switchgear', 'shift work', 'fault finding', 'trade tested'],
    yearsExperience: 5,
    fit: { 'job-0412': 89, 'job-0398': 74, 'job-0421': 95 },
    why: {
      'job-0412': 'MV/LV switchgear · shift ready',
      'job-0398': 'Electrical, limited instrumentation',
      'job-0421': 'MV/LV switchgear · trade tested',
    },
    phone: '+27 71 904 3319',
    email: 'lethabo.m@example.co.za',
  },
  {
    id: 'c-104',
    name: 'Bongani Khumalo',
    initials: 'BK',
    color: '#7C3AED',
    headline: 'Millwright Artisan',
    location: 'Newcastle',
    skills: ['gearboxes', 'conveyor systems', 'hydraulics', 'trade tested'],
    yearsExperience: 5,
    fit: { 'job-0412': 85, 'job-0398': 58, 'job-0421': 66 },
    why: {
      'job-0412': 'Gearboxes · conveyor systems · 5 yrs',
      'job-0398': 'Mechanical, not instrumentation',
      'job-0421': 'Mechanical background',
    },
    phone: '+27 72 118 6604',
    email: 'bongani.k@example.co.za',
  },
  {
    id: 'c-105',
    name: 'Tumi Masilela',
    initials: 'TM',
    color: '#BE185D',
    headline: 'Industrial Electrician',
    location: 'Pinetown',
    skills: ['MV/LV', 'PLC', 'fault finding', 'motor control'],
    yearsExperience: 7,
    fit: { 'job-0412': 80, 'job-0398': 77, 'job-0421': 92 },
    why: {
      'job-0412': 'PLC and fault finding, electrical side',
      'job-0398': 'PLC, some instrumentation',
      'job-0421': 'Motor control · fault finding · local',
    },
    phone: '+27 76 330 1287',
    email: 'tumi.m@example.co.za',
  },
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

export function getJobs(): Job[] {
  return JOBS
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
