import type { Tone } from './theme'

export type Role = 'recruitment' | 'sales' | 'hr' | 'management' | 'it_admin'

export interface User {
  id: string
  name: string
  title: string
  initials: string
  role: Role
  /** Avatar background colour. */
  color: string
}

export interface Kpi {
  id: string
  label: string
  value: string
  note?: string
  tone: Tone
  /** Small white pill in the top-right corner, e.g. "+12%" or "Goal 8". */
  badge?: string
  /** Recent values, drawn as a small trend line. */
  trend?: number[]
  /** 0–100. Draws a progress bar with the percentage when set. */
  progress?: number
}

export type JobStatus = 'Open' | 'On hold' | 'Filled'

export interface Requirement {
  label: string
  kind: 'Required' | 'Preferred'
  /** Words that, found in a CV's skills or headline, count as meeting it. */
  keywords: string[]
}

export interface Job {
  id: string
  code: string
  title: string
  client: string
  location: string
  /** Search text a recruiter would type for this job. */
  spec: string
  status: JobStatus
  openings: number
  salary: string
  posted: string
  owner: string
  summary: string
  requirements: Requirement[]
}

export type CandidateStatus = 'Available' | 'Interviewing' | 'Placed' | 'Not looking'

export interface WorkHistoryItem {
  role: string
  employer: string
  period: string
  summary: string
}

export interface ActivityItem {
  id: string
  text: string
  when: string
}

export interface Candidate {
  id: string
  name: string
  initials: string
  color: string
  headline: string
  location: string
  skills: string[]
  yearsExperience: number
  /** Fit score per job id, 0–100. */
  fit: Record<string, number>
  /** One-line reason the candidate fits, per job id. */
  why: Record<string, string>
  phone: string
  email: string
  status: CandidateStatus
  notice: string
  expectedSalary: string
  /** POPIA consent valid until this date (display text). */
  consentUntil: string
  cvFile: string
  updated: string
  history: WorkHistoryItem[]
  activity: ActivityItem[]
}

export type StageId = 'sourced' | 'screened' | 'interview' | 'submitted' | 'placed'

export interface Stage {
  id: StageId
  label: string
  color: string
}

/** A candidate put forward for a job, and how far they've got. */
export interface Application {
  id: string
  candidateId: string
  jobId: string
  stage: StageId
  /** Short note shown on the board card, e.g. "Teams · Thu 11:00". */
  next: string
  favourite: boolean
}

export type AgendaKind = 'call' | 'interview' | 'review' | 'client'

export interface AgendaItem {
  id: string
  time: string
  kind: AgendaKind
  title: string
  with: string
  /** e.g. "Microsoft Teams", "On site · Howick" */
  where?: string
  status?: { label: string; tone: Tone }
}

export interface ReplyDraft {
  id: string
  from: string
  subject: string
  received: string
  preview: string
  draft: string
}

export interface PipelineStage {
  id: string
  label: string
  count: number
  color: string
}

export interface LeaderboardEntry {
  id: string
  name: string
  team: string
  placements: number
  revenue: string
}

export interface MatchResult {
  candidate: Candidate
  fit: number
  why: string
}
