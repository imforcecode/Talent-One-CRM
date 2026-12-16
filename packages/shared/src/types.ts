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

export interface Job {
  id: string
  code: string
  title: string
  client: string
  location: string
  /** Search text a recruiter would type for this job. */
  spec: string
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
