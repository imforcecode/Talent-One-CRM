// One search box for the whole CRM: candidates, jobs, leads, clients, emails and calls.
// Each department only gets hits from the records it can open.

import type { RecruitmentState } from './recruitment'
import { senderName } from './mail'
import { stageInfo } from './sales'
import { searchItems } from './text-match'
import type { Role } from './types'

export type SearchKind = 'candidate' | 'job' | 'lead' | 'client' | 'message' | 'call'

export interface SearchHit {
  kind: SearchKind
  id: string
  title: string
  detail: string
}

export const SEARCH_GROUPS: { kind: SearchKind; label: string }[] = [
  { kind: 'candidate', label: 'Candidates' },
  { kind: 'job', label: 'Jobs' },
  { kind: 'lead', label: 'Leads' },
  { kind: 'client', label: 'Clients' },
  { kind: 'message', label: 'Emails' },
  { kind: 'call', label: 'Calls' },
]

/** Which record kinds each department can search. */
export const SEARCHABLE: Record<Role, SearchKind[]> = {
  recruitment: ['candidate', 'job', 'message', 'call'],
  sales: ['lead', 'client', 'message', 'call'],
  hr: ['lead', 'message', 'call'],
  management: ['lead', 'client', 'message', 'call'],
  it_admin: ['message', 'call'],
}

/** Up to `per` hits of each kind. Small spelling mistakes are forgiven. */
export function searchAll(state: RecruitmentState, query: string, per = 4, role: Role = 'recruitment'): SearchHit[] {
  const allowed = new Set(SEARCHABLE[role])
  if (!query.trim()) return []
  const candidates = searchItems(state.candidates, query, (c) => [c.name, c.headline, c.location, c.skills.join(' '), c.email, c.phone])
    .slice(0, per)
    .map((c): SearchHit => ({ kind: 'candidate', id: c.id, title: c.name, detail: `${c.headline} · ${c.location}` }))
  const jobs = searchItems(state.jobs, query, (j) => [j.title, j.client, j.location, j.code, j.spec])
    .slice(0, per)
    .map((j): SearchHit => ({ kind: 'job', id: j.id, title: j.title, detail: `${j.client} · ${j.location} · ${j.status}` }))
  const leads = searchItems(state.leads, query, (l) => [l.company, l.sector, l.city, l.contact.name, l.contact.email, l.contact.phone, l.roles])
    .slice(0, per)
    .map((l): SearchHit => ({ kind: 'lead', id: l.id, title: l.company, detail: `${stageInfo(l.stage).label} · ${l.contact.name} · ${l.city}` }))
  const clients = searchItems(state.clients, query, (c) => [c.company, c.sector, c.city, c.contacts.map((p) => `${p.name} ${p.email} ${p.phone}`).join(' ')])
    .slice(0, per)
    .map((c): SearchHit => ({ kind: 'client', id: c.id, title: c.company, detail: `${c.sector} · ${c.city}` }))
  const messages = searchItems(state.messages.filter((m) => m.folder !== 'trash'), query, (m) => [m.subject, m.from, m.fromEmail, m.to.map((r) => `${r.name} ${r.email}`).join(' ')])
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, per)
    .map((m): SearchHit => ({ kind: 'message', id: m.id, title: m.subject || '(no subject)', detail: `${senderName(m)} · ${m.at.slice(0, 10)}` }))
  const calls = searchItems(state.calls, query, (c) => [c.contact, c.number, c.number.replace(/ /g, ''), c.notes])
    .slice(0, per)
    .map((c): SearchHit => ({ kind: 'call', id: c.id, title: c.contact, detail: `${c.direction} · ${c.date} ${c.time}` }))
  return [...candidates, ...jobs, ...leads, ...clients, ...messages, ...calls].filter((h) => allowed.has(h.kind))
}
