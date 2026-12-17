// Job posts: recruiters create, edit, delete and share them on social media.
// The apps show the controls with can(role, 'jobs.manage'); the reducer
// checks it again, and so will the server.

import { can } from './permissions'
import type { RecruitmentState } from './recruitment'
import type { Job, JobStatus, Requirement, Role, SocialNetwork } from './types'

export const JOB_STATUSES: JobStatus[] = ['Open', 'On hold', 'Filled']
export const SOCIAL_NETWORKS: SocialNetwork[] = ['LinkedIn', 'Facebook', 'X', 'WhatsApp', 'Email', 'Link']

/** Public careers page. A fictional domain until the real site exists. */
export const CAREERS_BASE = 'https://careers.talentone.example/jobs'

export interface JobInput {
  title: string
  client: string
  location: string
  salary: string
  openings: number
  status: JobStatus
  summary: string
  /** One per line; a line starting with "Nice to have:" or "Preferred:" is Preferred. */
  requirements: { label: string; kind: Requirement['kind'] }[]
  confidential: boolean
  closes: string
}

export type JobAction =
  | { type: 'saveJob'; id: string; job: JobInput; by: Role; byName: string; at: string }
  | { type: 'deleteJob'; jobId: string; by: Role }
  | { type: 'logJobShare'; jobId: string; network: SocialNetwork; by: Role; byName: string; at: string }

const JOB_TYPES = new Set<string>(['saveJob', 'deleteJob', 'logJobShare'])
export const isJobAction = (a: { type: string }): a is JobAction => JOB_TYPES.has(a.type)

const STOP = new Set(['and', 'or', 'the', 'a', 'an', 'of', 'in', 'with', 'for', 'to', 'years', 'year', 'experience', 'valid', 'must', 'have'])

/** Words in a requirement that, found in a CV, count as meeting it. */
export function keywordsFor(label: string): string[] {
  const words = label.toLowerCase().replace(/[^a-z0-9+#&\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w))
  return words.length ? [...new Set(words)] : [label.toLowerCase()]
}

/** "JOB-0421" → next free number after the highest one. */
export function nextJobCode(jobs: Job[]): string {
  const max = jobs.reduce((n, j) => Math.max(n, Number(j.code.replace(/\D/g, '')) || 0), 0)
  return `JOB-${String(max + 1).padStart(4, '0')}`
}

/** "2026-12-17" → "17 Dec 2026", the format posted dates use. */
export function postedDate(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function emptyJob(): JobInput {
  return { title: '', client: '', location: '', salary: '', openings: 1, status: 'Open', summary: '', requirements: [], confidential: false, closes: '' }
}

export function jobToInput(j: Job): JobInput {
  return {
    title: j.title, client: j.client, location: j.location, salary: j.salary, openings: j.openings, status: j.status,
    summary: j.summary, requirements: j.requirements.map((r) => ({ label: r.label, kind: r.kind })),
    confidential: !!j.confidential, closes: j.closes ?? '',
  }
}

/** Requirements typed one per line. */
export function parseRequirements(text: string): JobInput['requirements'] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(nice to have|preferred)\s*:\s*/i)
    return m ? { label: l.slice(m[0].length), kind: 'Preferred' as const } : { label: l.replace(/^[-•*]\s*/, ''), kind: 'Required' as const }
  }).filter((r) => r.label)
}

export function requirementsText(reqs: JobInput['requirements']): string {
  return reqs.map((r) => (r.kind === 'Preferred' ? `Nice to have: ${r.label}` : r.label)).join('\n')
}

/** What's wrong with the form, or null when it can be saved. */
export function jobProblem(j: JobInput): string | null {
  if (j.title.trim().length < 3) return 'Add the job title.'
  if (!j.client.trim()) return 'Add the client.'
  if (!j.location.trim()) return 'Add where the job is.'
  if (!Number.isInteger(j.openings) || j.openings < 1 || j.openings > 500) return 'Openings must be a whole number from 1 to 500.'
  if (j.summary.trim().length < 20) return 'Describe the role in a sentence or two.'
  if (j.closes && !/^\d{4}-\d{2}-\d{2}$/.test(j.closes)) return 'Enter the closing date as YYYY-MM-DD.'
  return null
}

export function jobsReducer(state: RecruitmentState, action: JobAction): RecruitmentState {
  if (!can(action.by, 'jobs.manage')) return state
  switch (action.type) {
    case 'saveJob': {
      const j = action.job
      if (jobProblem(j)) return state
      const existing = state.jobs.find((x) => x.id === action.id)
      const fields = {
        title: j.title.trim(), client: j.client.trim(), location: j.location.trim(), salary: j.salary.trim() || 'Market related',
        openings: j.openings, status: j.status, summary: j.summary.trim(), spec: `${j.title.trim()} ${j.location.trim()}`.toLowerCase(),
        requirements: j.requirements.map((r) => ({ label: r.label.trim(), kind: r.kind, keywords: keywordsFor(r.label) })),
        confidential: j.confidential, closes: j.closes || undefined,
      }
      if (existing) return { ...state, jobs: state.jobs.map((x) => (x.id === existing.id ? { ...x, ...fields } : x)) }
      const job: Job = { id: action.id, code: nextJobCode(state.jobs), posted: postedDate(action.at), owner: action.byName, shares: [], ...fields }
      return { ...state, jobs: [job, ...state.jobs] }
    }
    case 'deleteJob': {
      const job = state.jobs.find((j) => j.id === action.jobId)
      if (!job) return state
      const goneInterviews = new Set(state.interviews.filter((i) => i.jobId === job.id).map((i) => i.id))
      const notThisJob = <T extends { links: { kind: string; id: string }[] }>(x: T): T => ({ ...x, links: x.links.filter((l) => !(l.kind === 'job' && l.id === job.id)) })
      return {
        ...state,
        jobs: state.jobs.filter((j) => j.id !== job.id),
        applications: state.applications.filter((a) => a.jobId !== job.id),
        interviews: state.interviews.filter((i) => !goneInterviews.has(i.id)),
        events: state.events.filter((e) => !e.interviewId || !goneInterviews.has(e.interviewId)).map(notThisJob),
        tasks: state.tasks.map(notThisJob),
        messages: state.messages.map(notThisJob),
        calls: state.calls.map(notThisJob),
      }
    }
    case 'logJobShare':
      return { ...state, jobs: state.jobs.map((j) => (j.id === action.jobId ? { ...j, shares: [{ network: action.network, at: action.at, by: action.byName }, ...(j.shares ?? [])] } : j)) }
  }
}

/** What deleting a job takes with it, for the confirm step. */
export function deleteImpact(state: RecruitmentState, jobId: string) {
  return {
    candidates: state.applications.filter((a) => a.jobId === jobId).length,
    interviews: state.interviews.filter((i) => i.jobId === jobId).length,
  }
}

// ---------------------------------------------------------------------------
// Sharing

export function jobUrl(job: Job): string {
  return `${CAREERS_BASE}/${job.code.toLowerCase()}`
}

function employer(job: Job): string {
  return job.confidential ? 'a confidential client' : job.client
}

/** The post as people will read it on each network. X is kept under 280 characters. */
export function jobPostText(job: Job, network: SocialNetwork): string {
  const tag = `#hiring #${job.location.split(/[\s,]+/)[0]?.replace(/[^A-Za-z]/g, '') || 'SouthAfrica'}jobs`
  const required = job.requirements.filter((r) => r.kind === 'Required').slice(0, 4).map((r) => r.label)
  const closes = job.closes ? `Applications close ${postedDate(job.closes)}.` : ''
  if (network === 'X') {
    const base = `We're hiring: ${job.title} in ${job.location} for ${employer(job)}. ${job.openings > 1 ? `${job.openings} openings. ` : ''}Apply:`
    return `${base} ${jobUrl(job)} ${tag}`.length <= 280 ? `${base}` : `We're hiring: ${job.title}, ${job.location}. Apply:`
  }
  const lines = [
    `We're hiring: ${job.title}${job.openings > 1 ? ` (${job.openings} openings)` : ''}`,
    `${job.location} · ${job.salary} · for ${employer(job)}`,
    '',
    job.summary,
    ...(required.length ? ['', 'What you need:', ...required.map((r) => `• ${r}`)] : []),
    ...(closes ? ['', closes] : []),
  ]
  if (network === 'WhatsApp' || network === 'Email' || network === 'Link') lines.push('', `Apply here: ${jobUrl(job)}`)
  if (network !== 'Email') lines.push('', `${tag} #TalentOne`)
  return lines.join('\n')
}

/** The address that opens each network's own share screen with the post filled in. */
export function shareLink(job: Job, network: SocialNetwork, postText?: string): string {
  const url = encodeURIComponent(jobUrl(job))
  const text = encodeURIComponent(postText ?? jobPostText(job, network))
  switch (network) {
    case 'LinkedIn': return `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
    case 'Facebook': return `https://www.facebook.com/sharer/sharer.php?u=${url}`
    case 'X': return `https://x.com/intent/post?text=${text}&url=${url}`
    case 'WhatsApp': return `https://wa.me/?text=${text}`
    case 'Email': return `mailto:?subject=${encodeURIComponent(`Job: ${job.title}, ${job.location}`)}&body=${text}`
    case 'Link': return jobUrl(job)
  }
}

/** LinkedIn and Facebook take only the link, so the text is copied for pasting. */
export const NEEDS_PASTE: SocialNetwork[] = ['LinkedIn', 'Facebook']

export function shareSummary(job: Job): string {
  const s = job.shares ?? []
  if (!s.length) return 'Not shared yet'
  const nets = [...new Set(s.map((x) => x.network))]
  return `Shared ${s.length} ${s.length === 1 ? 'time' : 'times'} · ${nets.join(', ')}`
}
