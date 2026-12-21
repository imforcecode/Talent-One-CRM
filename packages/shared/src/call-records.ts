// Company call records: every call on every extension, for HR and managers.
// They pick a period and extensions, see the totals, export or print the
// report, and look after the log (notes, tags, flags, archive, delete).
// Recordings stay in CRM storage; this log holds what happened on each call.

import type { RecruitmentState } from './recruitment'
import type { Kpi, Role } from './types'
import { can } from './permissions'
import { LIMITS, cleanText } from './limits'

export interface Extension {
  ext: string
  /** The person on it, or a shared line such as Reception. */
  name: string
  userId?: string
  department: Role
  active: boolean
  /** e.g. "Main line" or "Left 30 Nov" */
  label?: string
}

export type CallLogDirection = 'Outgoing' | 'Incoming' | 'Missed' | 'Internal'

export const CALL_TAGS = ['Follow-up', 'Complaint', 'Quality check', 'Training', 'Dispute', 'Keep'] as const
export type CallTag = (typeof CALL_TAGS)[number]

export interface CallLogEntry {
  id: string
  date: string
  time: string
  ext: string
  staffName: string
  department: Role
  direction: CallLogDirection
  /** Who was on the other end. "Candidate" when the viewer may not see candidates. */
  party: string
  company?: string
  number: string
  partyKind: 'lead' | 'client' | 'candidate' | 'internal' | 'unknown'
  /** Seconds connected. 0 for a missed call. */
  duration: number
  recorded: boolean
  outcome?: string
  tags: CallTag[]
  note: string
  /** Marked for a manager to look at. */
  flagged: boolean
  /** Hidden from reports and exports until restored. */
  archived: boolean
}

/** What HR and managers did to the log: exports, prints, deletes. Kept for POPIA. */
export interface CallLogEvent { id: string; at: string; by: string; action: string; detail: string }

// ---------------------------------------------------------------------------
// Periods

export const CALL_PERIODS = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month', 'Custom'] as const
export type CallPeriod = (typeof CALL_PERIODS)[number]

const iso = (d: Date) => d.toISOString().slice(0, 10)
const day = (s: string) => new Date(`${s}T00:00:00Z`)
function shift(s: string, days: number) { const d = day(s); d.setUTCDate(d.getUTCDate() + days); return iso(d) }

/** First and last day (inclusive) of a period, counted from today. Weeks start on Monday. */
export function periodRange(period: CallPeriod, today: string, custom?: { from: string; to: string }): { from: string; to: string } {
  const monday = shift(today, -((day(today).getUTCDay() + 6) % 7))
  const [y, m] = today.split('-').map(Number) as [number, number]
  switch (period) {
    case 'Today': return { from: today, to: today }
    case 'Yesterday': { const y1 = shift(today, -1); return { from: y1, to: y1 } }
    case 'This week': return { from: monday, to: today }
    case 'Last week': return { from: shift(monday, -7), to: shift(monday, -1) }
    case 'This month': return { from: `${y}-${String(m).padStart(2, '0')}-01`, to: today }
    case 'Last month': {
      const first = new Date(Date.UTC(y, m - 2, 1))
      const last = new Date(Date.UTC(y, m - 1, 0))
      return { from: iso(first), to: iso(last) }
    }
    case 'Custom': {
      const from = isIsoDate(custom?.from) ? custom!.from : today
      const to = isIsoDate(custom?.to) ? custom!.to : today
      return from <= to ? { from, to } : { from: to, to: from }
    }
  }
}

export const isIsoDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(day(v).getTime())

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function shortDate(s: string): string {
  const [yy, mm, dd] = s.split('-')
  return `${Number(dd)} ${MONTHS[Number(mm) - 1]} ${yy}`
}
export function rangeLabel(r: { from: string; to: string }): string {
  return r.from === r.to ? shortDate(r.from) : `${shortDate(r.from)} to ${shortDate(r.to)}`
}

// ---------------------------------------------------------------------------
// Filtering and totals

export const CALL_DIRECTIONS = ['All', 'Outgoing', 'Incoming', 'Missed', 'Internal'] as const
export type CallDirectionFilter = (typeof CALL_DIRECTIONS)[number]

export interface CallLogFilter {
  from: string
  to: string
  /** Empty means every extension. */
  exts: string[]
  direction: CallDirectionFilter
  query: string
  /** Only calls flagged for review. */
  flaggedOnly?: boolean
  /** Show archived calls instead of the live log. */
  archived?: boolean
}

export function filterCallLog(log: CallLogEntry[], f: CallLogFilter): CallLogEntry[] {
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean)
  return log
    .filter((c) => c.archived === !!f.archived)
    .filter((c) => c.date >= f.from && c.date <= f.to)
    .filter((c) => f.exts.length === 0 || f.exts.includes(c.ext))
    .filter((c) => f.direction === 'All' || c.direction === f.direction)
    .filter((c) => !f.flaggedOnly || c.flagged)
    .filter((c) => {
      if (!words.length) return true
      const hay = [c.party, c.company ?? '', c.number, c.staffName, `ext ${c.ext}`, c.outcome ?? '', c.note, ...c.tags].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w))
    })
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
}

export interface CallTotals { calls: number; answered: number; missed: number; outgoing: number; incoming: number; internal: number; talkSeconds: number; avgSeconds: number; recorded: number }

export function callTotals(list: CallLogEntry[]): CallTotals {
  const connected = list.filter((c) => c.direction !== 'Missed')
  const talk = connected.reduce((s, c) => s + c.duration, 0)
  return {
    calls: list.length,
    answered: connected.length,
    missed: list.length - connected.length,
    outgoing: list.filter((c) => c.direction === 'Outgoing').length,
    incoming: list.filter((c) => c.direction === 'Incoming').length,
    internal: list.filter((c) => c.direction === 'Internal').length,
    talkSeconds: talk,
    avgSeconds: connected.length ? Math.round(talk / connected.length) : 0,
    recorded: list.filter((c) => c.recorded).length,
  }
}

export interface ExtensionTotals extends CallTotals { ext: string; name: string; department: Role; active: boolean }

/** One line per extension, busiest first. Extensions with no calls in the period are left out unless asked for. */
export function totalsByExtension(list: CallLogEntry[], extensions: Extension[], includeEmpty = false): ExtensionTotals[] {
  return extensions
    .map((e) => ({ ext: e.ext, name: e.name, department: e.department, active: e.active, ...callTotals(list.filter((c) => c.ext === e.ext)) }))
    .filter((t) => includeEmpty || t.calls > 0)
    .sort((a, b) => b.calls - a.calls || a.ext.localeCompare(b.ext))
}

/** Calls per day across the range (at most the last 14 days), for the trend lines. */
export function dailyCalls(list: CallLogEntry[], r: { from: string; to: string }, pick: (c: CallLogEntry) => boolean = () => true): number[] {
  const days: string[] = []
  for (let d = r.to; d >= r.from && days.length < 14; d = shift(d, -1)) days.unshift(d)
  return days.map((d) => list.filter((c) => c.date === d && pick(c)).length)
}

/** The four cards at the top of Call records. */
export function callLogKpis(list: CallLogEntry[], r: { from: string; to: string }): Kpi[] {
  const t = callTotals(list)
  const trend = (f?: (c: CallLogEntry) => boolean) => { const v = dailyCalls(list, r, f); return v.length > 1 ? v : undefined }
  return [
    { id: 'calls', label: 'Calls', value: String(t.calls), note: `${t.outgoing} out · ${t.incoming} in`, tone: 'blue', trend: trend() },
    { id: 'answered', label: 'Answered', value: String(t.answered), note: `${t.recorded} recorded`, tone: 'teal', badge: t.calls ? `${Math.round((t.answered / t.calls) * 100)}%` : undefined, trend: trend((c) => c.direction !== 'Missed') },
    { id: 'missed', label: 'Missed', value: String(t.missed), note: t.calls ? `${Math.round((t.missed / t.calls) * 100)}% of calls` : 'None missed', tone: t.missed ? 'red' : 'green', trend: trend((c) => c.direction === 'Missed') },
    { id: 'talk', label: 'Talk time', value: talkTime(t.talkSeconds), note: `Average call ${clockDuration(t.avgSeconds)}`, tone: 'lavender' },
  ]
}

/** "12 min 30 s", "1 h 05 min" */
export function talkTime(seconds: number): string {
  if (seconds <= 0) return '0 min'
  if (seconds < 60) return `${seconds} s`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h) return `${h} h ${String(m).padStart(2, '0')} min`
  return s && m < 10 ? `${m} min ${s} s` : `${m} min`
}

/** "12:34" for the table. */
export function clockDuration(seconds: number): string {
  if (seconds <= 0) return '–'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

// ---------------------------------------------------------------------------
// Export and print

const CSV_COLUMNS = ['Date', 'Time', 'Extension', 'Staff', 'Department', 'Direction', 'Contact', 'Company', 'Number', 'Duration (s)', 'Duration', 'Recorded', 'Outcome', 'Tags', 'Flagged', 'Note'] as const

function csvCell(v: string | number): string {
  // A cell starting with = + - @ runs as a formula in Excel: neutralise it.
  // Phone numbers such as +27 82 555 0101 are safe and stay as they are.
  const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) && !/^\+[\d *]+$/.test(v) ? `'${v}` : String(v)
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

const DEPT: Record<Role, string> = { recruitment: 'Recruitment', sales: 'Sales', hr: 'HR', management: 'Management', it_admin: 'IT Admin' }
export const departmentLabel = (r: Role) => DEPT[r]

export function callLogToCsv(list: CallLogEntry[]): string {
  const rows = list.map((c) => [
    c.date, c.time, c.ext, c.staffName, DEPT[c.department], c.direction, c.party, c.company ?? '', c.number,
    c.duration, c.duration > 0 ? clockDuration(c.duration) : '', c.recorded ? 'Yes' : 'No', c.outcome ?? '', c.tags.join('; '), c.flagged ? 'Yes' : 'No', c.note,
  ].map(csvCell).join(','))
  // A BOM so Excel opens names with accents correctly.
  return '\uFEFF' + [CSV_COLUMNS.join(','), ...rows].join('\r\n')
}

export function csvFileName(r: { from: string; to: string }): string {
  return `call-records-${r.from}${r.to !== r.from ? `-to-${r.to}` : ''}.csv`
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)

export interface PrintOptions {
  range: { from: string; to: string }
  /** e.g. "Extensions 201, 301 · Missed only" */
  scope: string
  printedBy: string
  printedAt: string
  extensions: Extension[]
  /** Leave out the call-by-call list and print the totals only. */
  summaryOnly?: boolean
}

/**
 * A complete, printable page: the period, the totals, one line per extension
 * and every call. The web app prints it from a hidden frame; the phone app
 * hands it to the system print dialog (or saves it as a PDF).
 */
export function callLogPrintHtml(list: CallLogEntry[], o: PrintOptions): string {
  const t = callTotals(list)
  const byExt = totalsByExtension(list, o.extensions)
  const stat = (label: string, value: string) => `<div class="stat"><div class="v">${esc(value)}</div><div class="l">${esc(label)}</div></div>`
  const extRows = byExt.map((e) => `<tr><td>${esc(e.ext)}</td><td>${esc(e.name)}${e.active ? '' : ' <span class="muted">(inactive)</span>'}</td><td>${esc(DEPT[e.department])}</td><td class="n">${e.calls}</td><td class="n">${e.outgoing}</td><td class="n">${e.incoming}</td><td class="n">${e.missed}</td><td class="n">${esc(talkTime(e.talkSeconds))}</td><td class="n">${esc(clockDuration(e.avgSeconds))}</td></tr>`).join('')
  const callRows = list.map((c) => `<tr${c.direction === 'Missed' ? ' class="missed"' : ''}><td>${esc(shortDate(c.date))}</td><td>${esc(c.time)}</td><td>${esc(c.ext)}</td><td>${esc(c.staffName)}</td><td>${esc(c.direction)}</td><td>${esc(c.party)}${c.company ? `<div class="muted">${esc(c.company)}</div>` : ''}</td><td>${esc(c.number)}</td><td class="n">${esc(clockDuration(c.duration))}</td><td>${esc(c.outcome ?? '')}${c.tags.length ? `<div class="muted">${esc(c.tags.join(', '))}</div>` : ''}</td></tr>`).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Call records · ${esc(rangeLabel(o.range))}</title>
<style>
@page { size: A4 landscape; margin: 14mm 12mm; }
* { box-sizing: border-box; }
body { font-family: Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #141413; font-size: 10.5px; margin: 0; }
header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #141413; padding-bottom: 8px; margin-bottom: 12px; }
h1 { font-size: 18px; margin: 0 0 2px; } h2 { font-size: 12.5px; margin: 16px 0 6px; }
.muted { color: #686661; font-size: 9.5px; }
.stats { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
.stat { border: 1px solid #E8E6E1; border-radius: 6px; padding: 7px 9px; } .stat .v { font-size: 15px; font-weight: 700; } .stat .l { color: #686661; font-size: 9.5px; }
table { width: 100%; border-collapse: collapse; } th { text-align: left; font-weight: 600; color: #686661; border-bottom: 1px solid #141413; padding: 4px 5px; }
td { padding: 4px 5px; border-bottom: 1px solid #EEECE8; vertical-align: top; } td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
tr { page-break-inside: avoid; } thead { display: table-header-group; } tr.missed td { color: #B91C1C; }
footer { margin-top: 14px; color: #686661; font-size: 9px; }
</style></head><body>
<header><div><h1>Call records</h1><div>${esc(rangeLabel(o.range))} · ${esc(o.scope)}</div></div>
<div class="muted" style="text-align:right">Talent One · Confidential<br>Printed by ${esc(o.printedBy)}, ${esc(o.printedAt.replace('T', ' '))}</div></header>
<div class="stats">${stat('Calls', String(t.calls))}${stat('Answered', String(t.answered))}${stat('Missed', String(t.missed))}${stat('Outgoing / incoming', `${t.outgoing} / ${t.incoming}`)}${stat('Talk time', talkTime(t.talkSeconds))}${stat('Average call', clockDuration(t.avgSeconds))}</div>
<h2>By extension</h2>
<table><thead><tr><th>Ext</th><th>Person</th><th>Department</th><th class="n">Calls</th><th class="n">Out</th><th class="n">In</th><th class="n">Missed</th><th class="n">Talk time</th><th class="n">Average</th></tr></thead><tbody>${extRows || '<tr><td colspan="9" class="muted">No calls in this period.</td></tr>'}</tbody></table>
${o.summaryOnly ? '' : `<h2>Every call (${list.length})</h2>
<table><thead><tr><th>Date</th><th>Time</th><th>Ext</th><th>Staff</th><th>Direction</th><th>Contact</th><th>Number</th><th class="n">Duration</th><th>Outcome</th></tr></thead><tbody>${callRows || '<tr><td colspan="9" class="muted">No calls.</td></tr>'}</tbody></table>`}
<footer>Contains personal information (POPIA). Keep it filed securely and shred it when no longer needed. Candidate names and numbers are hidden outside Recruitment.</footer>
</body></html>`
}

/** "Extensions 201, 301 · Missed · matching "karoo"" for report headers. */
export function scopeLabel(f: CallLogFilter): string {
  const parts = [f.exts.length ? `Extension${f.exts.length > 1 ? 's' : ''} ${f.exts.join(', ')}` : 'All extensions']
  if (f.direction !== 'All') parts.push(`${f.direction} only`)
  if (f.flaggedOnly) parts.push('Flagged only')
  if (f.archived) parts.push('Archived')
  if (f.query.trim()) parts.push(`matching "${f.query.trim()}"`)
  return parts.join(' · ')
}

// ---------------------------------------------------------------------------
// Looking after the log

export type CallLogAction =
  | { type: 'callLogNote'; id: string; note: string; by: Role; byName: string; at: string }
  | { type: 'callLogTag'; id: string; tag: CallTag; by: Role; byName: string; at: string }
  | { type: 'callLogFlag'; ids: string[]; flagged: boolean; by: Role; byName: string; at: string }
  | { type: 'callLogArchive'; ids: string[]; archived: boolean; by: Role; byName: string; at: string }
  | { type: 'callLogDelete'; ids: string[]; reason: string; by: Role; byName: string; at: string }
  | { type: 'callLogExported'; what: 'CSV' | 'Print' | 'PDF'; count: number; scope: string; by: Role; byName: string; at: string }
  | { type: 'extensionUpdate'; ext: Extension; by: Role; byName: string; at: string }

const TYPES = new Set<string>(['callLogNote', 'callLogTag', 'callLogFlag', 'callLogArchive', 'callLogDelete', 'callLogExported', 'extensionUpdate'])
export const isCallLogAction = (a: { type: string }): a is CallLogAction => TYPES.has(a.type)

/** Calls tagged Keep or Dispute are on hold: they can't be deleted until the tag comes off. */
export const onHold = (c: CallLogEntry) => c.tags.includes('Keep') || c.tags.includes('Dispute')

/** Why these calls can't be deleted; empty when they can. */
export function deleteBlockers(log: CallLogEntry[], ids: string[], reason: string, role: Role): string[] {
  const out: string[] = []
  if (!can(role, 'calls.delete')) out.push('Only a manager can delete call records.')
  const picked = log.filter((c) => ids.includes(c.id))
  if (!picked.length) out.push('Choose the calls to delete.')
  if (picked.some((c) => !c.archived)) out.push('Archive calls before deleting them.')
  const held = picked.filter(onHold).length
  if (held) out.push(`${held} call${held > 1 ? 's are' : ' is'} on hold (Keep or Dispute). Take the tag off first.`)
  if (reason.trim().length < 5) out.push('Say why they are being deleted.')
  return out
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export function callLogReducer(state: RecruitmentState, action: CallLogAction): RecruitmentState {
  // The server checks the same permissions; this keeps a changed app honest too.
  if (!can(action.by, 'calls.records')) return state
  const log = (s: RecruitmentState, act: string, detail: string): RecruitmentState =>
    ({ ...s, callLogHistory: [{ id: `cle-${action.at}-${s.callLogHistory.length + 1}`, at: action.at, by: action.byName, action: act, detail }, ...s.callLogHistory] })
  const edit = (ids: string[], f: (c: CallLogEntry) => CallLogEntry) => state.callLog.map((c) => (ids.includes(c.id) ? f(c) : c))
  switch (action.type) {
    case 'callLogNote': {
      const c = state.callLog.find((x) => x.id === action.id)
      if (!c) return state
      const note = cleanText(action.note, LIMITS.note).trim()
      return log({ ...state, callLog: edit([c.id], (x) => ({ ...x, note })) }, note ? 'Added a note' : 'Removed a note', `${c.party}, ${shortDate(c.date)} ${c.time}, ext ${c.ext}`)
    }
    case 'callLogTag': {
      if (!CALL_TAGS.includes(action.tag)) return state
      const c = state.callLog.find((x) => x.id === action.id)
      if (!c) return state
      const on = !c.tags.includes(action.tag)
      return log({ ...state, callLog: edit([c.id], (x) => ({ ...x, tags: on ? [...x.tags, action.tag] : x.tags.filter((t) => t !== action.tag) })) },
        on ? `Tagged ${action.tag}` : `Removed tag ${action.tag}`, `${c.party}, ${shortDate(c.date)} ${c.time}`)
    }
    case 'callLogFlag': {
      const ids = action.ids.filter((id) => state.callLog.some((c) => c.id === id))
      if (!ids.length) return state
      return log({ ...state, callLog: edit(ids, (x) => ({ ...x, flagged: action.flagged })) }, action.flagged ? 'Flagged for review' : 'Cleared flag', plural(ids.length, 'call'))
    }
    case 'callLogArchive': {
      const ids = action.ids.filter((id) => state.callLog.some((c) => c.id === id))
      if (!ids.length) return state
      return log({ ...state, callLog: edit(ids, (x) => ({ ...x, archived: action.archived })) }, action.archived ? 'Archived' : 'Restored', plural(ids.length, 'call'))
    }
    case 'callLogDelete': {
      if (deleteBlockers(state.callLog, action.ids, action.reason, action.by).length) return state
      const reason = cleanText(action.reason, LIMITS.short).trim()
      return log({ ...state, callLog: state.callLog.filter((c) => !action.ids.includes(c.id)) }, 'Deleted permanently', `${plural(action.ids.length, 'call')} and their recordings · ${reason}`)
    }
    case 'callLogExported':
      return log(state, action.what === 'CSV' ? 'Exported to CSV' : action.what === 'PDF' ? 'Saved as PDF' : 'Printed', `${plural(action.count, 'call')} · ${action.scope}`)
    case 'extensionUpdate': {
      const e = action.ext
      if (!/^\d{2,6}$/.test(e.ext)) return state
      const before = state.extensions.find((x) => x.ext === e.ext)
      const name = cleanText(e.name, LIMITS.name).trim()
      if (!name) return state
      const next: Extension = { ...e, name, label: e.label ? cleanText(e.label, LIMITS.short).trim() || undefined : undefined }
      const extensions = before ? state.extensions.map((x) => (x.ext === e.ext ? next : x)) : [...state.extensions, next].sort((a, b) => a.ext.localeCompare(b.ext))
      const what = !before ? 'Added extension' : before.active !== next.active ? (next.active ? 'Turned on extension' : 'Turned off extension') : before.name !== next.name ? 'Moved extension' : 'Changed extension'
      return log({ ...state, extensions }, what, `${next.ext} · ${before && before.name !== next.name ? `${before.name} → ` : ''}${next.name}`)
    }
  }
}

/**
 * The log as a role may see it. Only Recruitment sees candidates, so for
 * everyone else a candidate's name and number are hidden. The server sends
 * the same masked data.
 */
export function callLogForRole(log: CallLogEntry[], role: Role): CallLogEntry[] {
  if (!can(role, 'calls.records')) return []
  if (can(role, 'candidates.view')) return log
  return log.map((c) => (c.partyKind === 'candidate' ? { ...c, party: 'Candidate', company: undefined, number: maskNumber(c.number) } : c))
}

/** "+27 82 419 2210" → "+27 82 *** **10" */
export function maskNumber(n: string): string {
  const digits = n.replace(/\D/g, '')
  if (digits.length < 6) return '***'
  return `${n.slice(0, 6)} *** **${digits.slice(-2)}`
}
