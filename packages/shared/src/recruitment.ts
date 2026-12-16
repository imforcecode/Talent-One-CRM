// Recruitment state and the rules for changing it. Pure functions only, so the
// web and phone apps can each keep this state in React (useReducer) and share
// the logic. When the API exists, each action becomes an API call and the
// reducer applies the server's answer.

import { APPLICATIONS, CANDIDATES, JOBS, STAGES } from './recruitment-data'
import type { Application, Candidate, CandidateStatus, Job, Requirement, StageId } from './types'

export { STAGES }

export interface RecruitmentState {
  jobs: Job[]
  candidates: Candidate[]
  applications: Application[]
}

export const initialRecruitmentState: RecruitmentState = {
  jobs: JOBS,
  candidates: CANDIDATES,
  applications: APPLICATIONS,
}

export interface NewCandidate {
  name: string
  headline: string
  location: string
  email: string
  phone: string
  skills: string[]
}

export type RecruitmentAction =
  | { type: 'moveApplication'; applicationId: string; stage: StageId }
  | { type: 'toggleFavourite'; applicationId: string }
  | { type: 'addToJob'; candidateId: string; jobId: string }
  | { type: 'removeApplication'; applicationId: string }
  | { type: 'addCandidate'; candidate: NewCandidate; id: string }
  | { type: 'setCandidateStatus'; candidateId: string; status: CandidateStatus }

const AVATAR_COLOURS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE185D']

export function initialsOf(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

export function recruitmentReducer(state: RecruitmentState, action: RecruitmentAction): RecruitmentState {
  switch (action.type) {
    case 'moveApplication':
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.applicationId ? { ...a, stage: action.stage } : a)),
      }
    case 'toggleFavourite':
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.applicationId ? { ...a, favourite: !a.favourite } : a)),
      }
    case 'addToJob': {
      const exists = state.applications.some((a) => a.candidateId === action.candidateId && a.jobId === action.jobId)
      if (exists) return state
      const app: Application = {
        id: `ap-${action.candidateId}-${action.jobId}`,
        candidateId: action.candidateId,
        jobId: action.jobId,
        stage: 'sourced',
        next: 'Call to screen',
        favourite: false,
      }
      return { ...state, applications: [...state.applications, app] }
    }
    case 'removeApplication':
      return { ...state, applications: state.applications.filter((a) => a.id !== action.applicationId) }
    case 'addCandidate': {
      const c = action.candidate
      const candidate: Candidate = {
        id: action.id,
        name: c.name.trim(),
        initials: initialsOf(c.name),
        color: AVATAR_COLOURS[state.candidates.length % AVATAR_COLOURS.length]!,
        headline: c.headline.trim(),
        location: c.location.trim(),
        skills: c.skills,
        yearsExperience: 0,
        fit: {},
        why: {},
        phone: c.phone.trim(),
        email: c.email.trim(),
        status: 'Available',
        notice: 'Unknown',
        expectedSalary: 'Not captured',
        consentUntil: 'Consent request sent',
        cvFile: 'No CV yet',
        updated: 'Just now',
        history: [],
        activity: [{ id: 'new', text: 'Added manually', when: 'Just now' }],
      }
      return { ...state, candidates: [candidate, ...state.candidates] }
    }
    case 'setCandidateStatus':
      return {
        ...state,
        candidates: state.candidates.map((c) => (c.id === action.candidateId ? { ...c, status: action.status } : c)),
      }
  }
}

// ---------------------------------------------------------------------------
// Read helpers

export function stageLabel(id: StageId): string {
  return STAGES.find((s) => s.id === id)?.label ?? id
}

export function stageColor(id: StageId): string {
  return STAGES.find((s) => s.id === id)?.color ?? '#9C9991'
}

export const CANDIDATE_STATUSES: CandidateStatus[] = ['Available', 'Interviewing', 'Placed', 'Not looking']

export const STATUS_TONE: Record<CandidateStatus, 'green' | 'amber' | 'lavender' | 'neutral'> = {
  Available: 'green',
  Interviewing: 'amber',
  Placed: 'lavender',
  'Not looking': 'neutral',
}

export function filterCandidates(
  candidates: Candidate[],
  { query = '', status }: { query?: string; status?: CandidateStatus | 'All' },
): Candidate[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return candidates.filter((c) => {
    if (status && status !== 'All' && c.status !== status) return false
    const haystack = [c.name, c.headline, c.location, c.email, ...c.skills].join(' ').toLowerCase()
    return words.every((w) => haystack.includes(w))
  })
}

/** Whether a candidate meets each of a job's requirements, judged from their skills and headline. */
export function requirementChecks(candidate: Candidate, job: Job): { requirement: Requirement; met: boolean }[] {
  const text = [candidate.headline, ...candidate.skills].join(' ').toLowerCase()
  return job.requirements.map((r) => ({ requirement: r, met: r.keywords.some((k) => text.includes(k.toLowerCase())) }))
}

export function applicationsForCandidate(state: RecruitmentState, candidateId: string) {
  return state.applications
    .filter((a) => a.candidateId === candidateId)
    .map((a) => ({ application: a, job: state.jobs.find((j) => j.id === a.jobId)! }))
}

export function applicationsForJob(state: RecruitmentState, jobId: string) {
  return state.applications
    .filter((a) => a.jobId === jobId)
    .map((a) => ({ application: a, candidate: state.candidates.find((c) => c.id === a.candidateId)! }))
}

/** Board columns: every stage with its applications, optionally for one job. */
export function boardColumns(state: RecruitmentState, jobId?: string) {
  const apps = state.applications.filter((a) => !jobId || a.jobId === jobId)
  return STAGES.map((stage) => ({
    stage,
    items: apps
      .filter((a) => a.stage === stage.id)
      .map((a) => ({
        application: a,
        candidate: state.candidates.find((c) => c.id === a.candidateId)!,
        job: state.jobs.find((j) => j.id === a.jobId)!,
      })),
  }))
}

export function stageCounts(state: RecruitmentState, jobId: string): Record<StageId, number> {
  const counts = { sourced: 0, screened: 0, interview: 0, submitted: 0, placed: 0 } as Record<StageId, number>
  for (const a of state.applications) if (a.jobId === jobId) counts[a.stage]++
  return counts
}
