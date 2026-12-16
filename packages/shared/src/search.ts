// One search box for the whole CRM: candidates, jobs, emails and calls.

import type { RecruitmentState } from './recruitment'
import { senderName } from './mail'

export type SearchKind = 'candidate' | 'job' | 'message' | 'call'

export interface SearchHit {
  kind: SearchKind
  id: string
  title: string
  detail: string
}

export const SEARCH_GROUPS: { kind: SearchKind; label: string }[] = [
  { kind: 'candidate', label: 'Candidates' },
  { kind: 'job', label: 'Jobs' },
  { kind: 'message', label: 'Emails' },
  { kind: 'call', label: 'Calls' },
]

/** Up to `per` hits of each kind whose text contains every word typed. */
export function searchAll(state: RecruitmentState, query: string, per = 4): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const match = (...text: (string | undefined)[]) => {
    const hay = text.join(' ').toLowerCase()
    return words.every((w) => hay.includes(w))
  }
  const candidates = state.candidates
    .filter((c) => match(c.name, c.headline, c.location, c.skills.join(' '), c.email, c.phone))
    .slice(0, per)
    .map((c): SearchHit => ({ kind: 'candidate', id: c.id, title: c.name, detail: `${c.headline} · ${c.location}` }))
  const jobs = state.jobs
    .filter((j) => match(j.title, j.client, j.location, j.code, j.spec))
    .slice(0, per)
    .map((j): SearchHit => ({ kind: 'job', id: j.id, title: j.title, detail: `${j.client} · ${j.location} · ${j.status}` }))
  const messages = state.messages
    .filter((m) => m.folder !== 'trash' && match(m.subject, m.from, m.fromEmail, m.to.map((r) => `${r.name} ${r.email}`).join(' ')))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, per)
    .map((m): SearchHit => ({ kind: 'message', id: m.id, title: m.subject || '(no subject)', detail: `${senderName(m)} · ${m.at.slice(0, 10)}` }))
  const calls = state.calls
    .filter((c) => match(c.contact, c.number, c.notes))
    .slice(0, per)
    .map((c): SearchHit => ({ kind: 'call', id: c.id, title: c.contact, detail: `${c.direction} · ${c.date} ${c.time}` }))
  return [...candidates, ...jobs, ...messages, ...calls]
}
