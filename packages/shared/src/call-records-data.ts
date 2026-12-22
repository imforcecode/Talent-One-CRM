// Sample company call records: every call on every extension, as the phone
// system (for example Microsoft Teams Phone) reports them. Until it is
// connected, this list is made from a fixed seed so it looks the same on
// every device and every reload.

import { CALLS, TODAY } from './comms-data'
import { CLIENTS, LEADS, SALES_CALLS } from './sales-data'
import type { CallLogEntry, Extension } from './call-records'
import type { CallRecord, Role } from './types'

/** Who sits on which extension. Reception takes the main line (+27 31 555 0100). */
export const EXTENSIONS: Extension[] = [
  { ext: '100', name: 'Reception', userId: undefined, department: 'management', active: true, label: 'Main line' },
  { ext: '101', name: 'Ruth Pillay', userId: 'u-ruth', department: 'management', active: true },
  { ext: '201', name: 'Sne Magubane', userId: 'u-sne', department: 'recruitment', active: true },
  { ext: '202', name: 'Sibusiso Mkhize', userId: 'u-sibu', department: 'recruitment', active: true },
  { ext: '203', name: 'Grace Zulu', userId: 'u-grace', department: 'recruitment', active: true },
  { ext: '204', name: 'Jacques Botha', userId: 'u-jacques', department: 'recruitment', active: false, label: 'Left 30 Nov' },
  { ext: '301', name: 'Cora-Lee', userId: 'u-kabelo', department: 'sales', active: true },
  { ext: '302', name: 'Ayanda Khoza', userId: 'u-ayanda', department: 'sales', active: true },
  { ext: '303', name: 'Lindiwe Ndlovu', userId: 'u-lindiwe', department: 'sales', active: true },
  { ext: '401', name: 'Naledi Khumalo', userId: 'u-naledi', department: 'hr', active: true },
  { ext: '501', name: 'Thabo Nkosi', userId: 'u-thabo', department: 'it_admin', active: true },
]

/** Each signed-in person's own extension, so their new calls land on it. */
export const EXT_BY_USER: Record<string, string> = Object.fromEntries(EXTENSIONS.filter((e) => e.userId).map((e) => [e.userId!, e.ext]))

// A small fixed random generator, so the sample is the same every time.
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

const OUTSIDE = [
  ...LEADS.filter((l) => l.contact.phone).map((l) => ({ party: l.contact.name, company: l.company, number: l.contact.phone, kind: 'lead' as const })),
  ...CLIENTS.flatMap((c) => c.contacts.filter((p) => p.phone).map((p) => ({ party: p.name, company: c.company, number: p.phone, kind: 'client' as const }))),
]

const CANDIDATE_NUMBERS = ['+27 82 419 2210', '+27 71 602 3381', '+27 83 774 0192', '+27 72 118 5520', '+27 61 930 2247', '+27 79 455 0613', '+27 84 207 9931', '+27 76 381 1150']
const CANDIDATE_NAMES = ['Sipho Mthembu', 'Thuli Mbatha', 'Kagiso Molefe', 'Ayesha Khan', 'Bongani Zwane', 'Refilwe Sithole', 'Werner du Toit', 'Nomsa Cele']

const OUTCOMES: Record<Role, string[]> = {
  recruitment: ['Interview booked', 'Left a message', 'Reference check', 'Offer discussed', 'Availability confirmed'],
  sales: ['Proposal follow-up', 'Meeting booked', 'Left a message', 'Needs a quote', 'Not interested'],
  hr: ['Hiring signal checked', 'Handed to Sales', 'Left a message', 'Contact confirmed'],
  management: ['Client review', 'Account escalation', 'Supplier call', 'Board call'],
  it_admin: ['Support call', 'Vendor call', 'Password reset'],
}

const pad = (n: number) => String(n).padStart(2, '0')

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function weekday(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay()
}

/** Turns a person's own call record into a line in the company log. */
function fromPersonal(c: CallRecord, ext: string): CallLogEntry {
  const e = EXTENSIONS.find((x) => x.ext === ext)!
  const [party, company] = c.contact.split(' · ')
  const kind = c.links.some((l) => l.kind === 'candidate') ? 'candidate' : c.links.some((l) => l.kind === 'client') ? 'client' : c.links.some((l) => l.kind === 'lead') ? 'lead' : 'unknown'
  return {
    id: `log-${c.id}`, date: c.date, time: c.time, ext, staffName: e.name, department: e.department,
    direction: c.direction, party: party!, company, number: c.number, partyKind: kind,
    duration: c.duration, recorded: c.recorded, outcome: c.summary ? c.summary.split('. ')[0]!.slice(0, 80) : undefined,
    tags: [], note: '', flagged: false, archived: false,
  }
}

/** Every call from 1 November to the demo's today, on every extension. */
export function seedCallLog(): CallLogEntry[] {
  const rand = rng(20261216)
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)]!
  const out: CallLogEntry[] = []
  const staff = EXTENSIONS.filter((e) => e.ext !== '100')
  let n = 0
  for (let day = '2026-11-02'; day <= TODAY; day = addDaysIso(day, 1)) {
    const wd = weekday(day)
    if (wd === 0 || wd === 6) continue
    for (const e of [EXTENSIONS[0]!, ...staff]) {
      if (e.ext === '204' && day > '2026-11-30') continue
      const busy = e.department === 'sales' ? 4 : e.department === 'recruitment' ? 3 : e.ext === '100' ? 4 : 1
      const count = Math.floor(rand() * (busy + 1))
      for (let i = 0; i < count; i++) {
        n++
        const hour = 8 + Math.floor(rand() * 9)
        const time = `${pad(hour)}:${pad(Math.floor(rand() * 60))}`
        const r = rand()
        const internal = r < 0.1 && e.ext !== '100'
        const reception = e.ext === '100'
        const direction: CallLogEntry['direction'] = internal ? 'Internal' : reception ? (r < 0.85 ? 'Incoming' : 'Missed') : r < 0.55 ? 'Outgoing' : r < 0.85 ? 'Incoming' : 'Missed'
        const toCandidate = !internal && e.department === 'recruitment' && rand() < 0.7
        let party: string, company: string | undefined, number: string, kind: CallLogEntry['partyKind']
        if (internal) {
          const other = pick(staff.filter((x) => x.ext !== e.ext && x.active))
          party = other.name; company = 'Talent One'; number = `ext ${other.ext}`; kind = 'internal'
        } else if (toCandidate) {
          const i2 = Math.floor(rand() * CANDIDATE_NAMES.length)
          party = CANDIDATE_NAMES[i2]!; company = undefined; number = CANDIDATE_NUMBERS[i2]!; kind = 'candidate'
        } else if (rand() < 0.12) {
          party = 'Unknown caller'; company = undefined; number = `+27 ${pick(['31', '11', '21', '33'])} 555 0${100 + Math.floor(rand() * 899)}`; kind = 'unknown'
        } else {
          const o = pick(OUTSIDE)
          party = o.party; company = o.company; number = o.number; kind = o.kind
        }
        const duration = direction === 'Missed' ? 0 : internal ? 30 + Math.floor(rand() * 240) : reception ? 15 + Math.floor(rand() * 90) : 40 + Math.floor(rand() * 1100)
        out.push({
          id: `log-${n}`, date: day, time, ext: e.ext, staffName: e.name, department: e.department,
          direction, party, company, number, partyKind: kind, duration,
          recorded: direction !== 'Missed' && direction !== 'Internal' && rand() > 0.06,
          outcome: direction === 'Missed' || internal ? undefined : e.ext === '100' ? 'Put through' : pick(OUTCOMES[e.department]),
          tags: [], note: '', flagged: false, archived: false,
        })
      }
    }
  }
  // The calls people already see on their own Calls page, on their extensions.
  out.push(...CALLS.map((c) => fromPersonal(c, '201')), ...SALES_CALLS.map((c) => fromPersonal(c, '301')))
  // A few already handled, so the management tools have something to show.
  const mark = (i: number, changes: Partial<CallLogEntry>) => { const x = out[i]; if (x) Object.assign(x, changes) }
  mark(4, { tags: ['Complaint'], flagged: true, note: 'Client unhappy with response time. Ruth to call back.' })
  mark(19, { tags: ['Quality check'], note: 'Good example for new starters.' })
  mark(37, { tags: ['Follow-up'] })
  mark(52, { tags: ['Training'], note: 'Use in January coaching session.' })
  mark(88, { flagged: true, tags: ['Quality check'] })
  return out.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
}

export const CALL_LOG: CallLogEntry[] = seedCallLog()
