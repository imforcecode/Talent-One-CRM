// Dialler rules shared by the web, desktop and phone apps. Audio comes from
// the phone system (for example Microsoft Teams Phone) once it's connected;
// until then a call runs as a simulation so the screens and the call log work.

import { CALLS } from './comms-data'
import { CANDIDATES } from './recruitment-data'
import { CLIENTS, LEADS, SALES_CALLS } from './sales-data'
import type { CallRecord, Client, Lead, LinkRef, Role } from './types'
import { can } from './permissions'

export const KEYPAD: { key: string; letters: string }[] = [
  { key: '1', letters: '' }, { key: '2', letters: 'ABC' }, { key: '3', letters: 'DEF' },
  { key: '4', letters: 'GHI' }, { key: '5', letters: 'JKL' }, { key: '6', letters: 'MNO' },
  { key: '7', letters: 'PQRS' }, { key: '8', letters: 'TUV' }, { key: '9', letters: 'WXYZ' },
  { key: '*', letters: '' }, { key: '0', letters: '+' }, { key: '#', letters: '' },
]

export interface PhoneContact {
  name: string
  number: string
  /** e.g. "Candidate" or "Midlands Dairy Co." */
  detail: string
  links: LinkRef[]
}

/** Keeps only what can be dialled: digits, and + * # . */
export function cleanNumber(raw: string): string {
  return raw.replace(/[^\d+*#]/g, '').replace(/(?!^)\+/g, '')
}

/** "0825550101" → "082 555 0101", "+27825550101" → "+27 82 555 0101" */
export function formatNumber(raw: string): string {
  const n = cleanNumber(raw)
  if (/^\+27\d{9}$/.test(n)) return `+27 ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}`
  if (/^0\d{9}$/.test(n)) return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`
  return n
}

/** Same number whether typed as 082… or +27 82… */
export function sameNumber(a: string, b: string): boolean {
  const norm = (x: string) => cleanNumber(x).replace(/^\+27/, '0')
  return norm(a) !== '' && norm(a) === norm(b)
}

/** People with a phone number: candidates, lead and client contacts, plus anyone you've called. */
export function phoneBook(candidates = CANDIDATES, leads: Lead[] = LEADS, clients: Client[] = CLIENTS, calls: CallRecord[] = [...CALLS, ...SALES_CALLS]): PhoneContact[] {
  const book: PhoneContact[] = candidates
    .filter((c) => c.phone)
    .map((c) => ({ name: c.name, number: c.phone, detail: c.headline, links: [{ kind: 'candidate', id: c.id }] }))
  const add = (p: PhoneContact) => { if (p.number && !book.some((b) => sameNumber(b.number, p.number))) book.push(p) }
  for (const l of leads) add({ name: l.contact.name, number: l.contact.phone, detail: l.company, links: [{ kind: 'lead', id: l.id }] })
  for (const c of clients) for (const p of c.contacts) add({ name: p.name, number: p.phone, detail: c.company, links: [{ kind: 'client', id: c.id }] })
  for (const call of calls) {
    const [name, company] = call.contact.split(' · ')
    add({ name: name!, number: call.number, detail: company ?? 'Contact', links: call.links })
  }
  return book
}

export function findContact(number: string, book = phoneBook()): PhoneContact | undefined {
  return book.find((c) => sameNumber(c.number, number))
}

/** Contacts whose name or number matches what was typed. */
export function searchPhoneBook(query: string, book = phoneBook()): PhoneContact[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const digits = cleanNumber(q).replace(/^\+27/, '0')
  return book.filter((c) =>
    c.name.toLowerCase().includes(q) ||
    (digits.length >= 3 && cleanNumber(c.number).replace(/^\+27/, '0').includes(digits)),
  ).slice(0, 5)
}

/** What a call window needs to know. Passed in the window's address. */
export interface CallSetup {
  id: string
  direction: 'Outgoing' | 'Incoming'
  name: string
  number: string
}

export function callQuery(c: CallSetup): string {
  return new URLSearchParams({ id: c.id, dir: c.direction, name: c.name, number: c.number }).toString()
}

export function parseCallQuery(search: string): CallSetup | null {
  const p = new URLSearchParams(search)
  const id = p.get('id')
  const number = p.get('number')
  if (!id || !number) return null
  return { id, direction: p.get('dir') === 'Incoming' ? 'Incoming' : 'Outgoing', name: p.get('name') ?? '', number }
}

/** A sample incoming call, until the phone system sends real ones. */
export function sampleIncoming(): CallSetup {
  return { id: `call-${Date.now()}`, direction: 'Incoming', name: 'Thandi Dlamini · Midlands Dairy Co.', number: '+27 33 555 0144' }
}

/** Sent from a call window back to the CRM when the call ends. */
export interface CallResult {
  setup: CallSetup
  answered: boolean
  /** Seconds connected */
  duration: number
  notes: string
  recorded: boolean
  at: string
}

// Recording. Every connected call is recorded automatically and the file goes
// to the CRM's own storage (never the phone or laptop). The caller hears a
// recording notice when the call connects, as POPIA requires; the recruiter
// can stop recording if the caller objects.

export const AUTO_RECORD = true

export const RECORDING_NOTICE = 'The caller hears: "This call is recorded for quality and record-keeping."'

/** Where a call's recording lives in CRM storage. */
export function recordingPath(call: { id: string; date: string }): string {
  const [y, m] = call.date.split('-')
  return `recordings/${y}/${m}/${call.id}.m4a`
}

/** Rough file size at 64 kbps mono. */
export function recordingSize(seconds: number): string {
  const bytes = seconds * 8000
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** What the call page says about recording. */
export function recordingState(call: { direction: string; recorded: boolean; transcript?: unknown[] }):
  'ready' | 'processing' | 'missed' | 'stopped' {
  if (call.direction === 'Missed') return 'missed'
  if (!call.recorded) return 'stopped'
  return call.transcript?.length ? 'ready' : 'processing'
}

/** The phone book for a role with no store at hand (e.g. the call window). Only Recruitment sees candidates. */
export function phoneBookForRole(role: Role): PhoneContact[] {
  return can(role, 'candidates.view') ? phoneBook() : phoneBook([], LEADS, CLIENTS, SALES_CALLS)
}
