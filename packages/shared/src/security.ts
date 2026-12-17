// IT Admin's control room: AI security agents and their alerts, tickets
// raised by staff, user management and the audit log. Only IT Admin manages
// these; everyone can raise a ticket and follow their own.

import type { RecruitmentState } from './recruitment'
import type { Kpi, Role } from './types'
import type { DirectoryUser } from './auth'
import { COMPANY_DOMAINS } from './auth'
import { can } from './permissions'
import { LIMITS, isEmail, isSafeUrl } from './limits'

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type AlertStatus = 'open' | 'investigating' | 'resolved' | 'dismissed'
export type AgentIcon = 'log-in' | 'key' | 'shield' | 'code' | 'lock' | 'activity'

export interface SecurityAgent { id: string; name: string; icon: AgentIcon; watches: string; lastRun: string; every: string }
export interface SecurityAlert {
  id: string; agentId: string; severity: Severity; status: AlertStatus; at: string
  title: string; detail: string; who: string
  /** The agent's plain-language read of what happened. */
  summary: string
  /** What the agent suggests doing. */
  action: string
}
export interface WatchSource { id: string; kind: 'github' | 'url' | 'database'; label: string; value: string; connected: boolean; hint: string }

export type TicketCategory = 'Access' | 'Bug' | 'Security' | 'Device' | 'Other'
export type TicketStatus = 'open' | 'in_progress' | 'waiting' | 'resolved'
export type TicketPriority = 'Low' | 'Normal' | 'High'
export interface TicketMessage { by: string; it: boolean; at: string; text: string }
export interface Ticket {
  id: string; number: number; subject: string; category: TicketCategory; priority: TicketPriority; status: TicketStatus
  from: { name: string; email: string; role: Role }; createdAt: string; messages: TicketMessage[]
  /** A reply the support agent drafted. IT checks it before sending. */
  suggestion?: string
}
export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string; level: 'info' | 'warning' }

export const SEVERITY_TONE: Record<Severity, 'red' | 'amber' | 'blue' | 'neutral'> = { critical: 'red', high: 'amber', medium: 'blue', low: 'neutral' }
export const SEVERITY_LABEL: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = { open: 'Open', investigating: 'Looking into it', resolved: 'Resolved', dismissed: 'Dismissed' }
export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = { open: 'New', in_progress: 'In progress', waiting: 'Waiting on user', resolved: 'Resolved' }
export const TICKET_STATUS_TONE: Record<TicketStatus, 'amber' | 'blue' | 'lavender' | 'green'> = { open: 'amber', in_progress: 'blue', waiting: 'lavender', resolved: 'green' }
export const TICKET_CATEGORIES: TicketCategory[] = ['Access', 'Bug', 'Security', 'Device', 'Other']
export const TICKET_PRIORITIES: TicketPriority[] = ['Low', 'Normal', 'High']
export const ALERT_VIEWS = ['Needs attention', 'Resolved', 'All'] as const
export type AlertView = (typeof ALERT_VIEWS)[number]
export const TICKET_VIEWS = ['Open', 'Waiting on user', 'Resolved', 'All'] as const
export type TicketView = (typeof TICKET_VIEWS)[number]

const RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }
const active = (a: SecurityAlert) => a.status === 'open' || a.status === 'investigating'

export function filterAlerts(list: SecurityAlert[], view: AlertView, agentId?: string): SecurityAlert[] {
  return list
    .filter((a) => (view === 'All' ? true : view === 'Resolved' ? !active(a) : active(a)))
    .filter((a) => !agentId || a.agentId === agentId)
    .sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.at.localeCompare(a.at))
}

export function filterTickets(list: Ticket[], view: TicketView, query = ''): Ticket[] {
  const q = query.trim().toLowerCase()
  return list
    .filter((t) => (view === 'All' ? true : view === 'Resolved' ? t.status === 'resolved' : view === 'Waiting on user' ? t.status === 'waiting' : t.status === 'open' || t.status === 'in_progress'))
    .filter((t) => !q || `${t.number} ${t.subject} ${t.from.name} ${t.category}`.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function filterAudit(list: AuditEntry[], query: string, level: 'All' | 'Warnings'): AuditEntry[] {
  const q = query.trim().toLowerCase()
  return list
    .filter((e) => level === 'All' || e.level === 'warning')
    .filter((e) => !q || `${e.actor} ${e.action} ${e.target}`.toLowerCase().includes(q))
    .sort((a, b) => b.at.localeCompare(a.at))
}

/** How worried the control room is right now. */
export function threatLevel(alerts: SecurityAlert[]): { label: string; tone: 'red' | 'amber' | 'green' } {
  const open = alerts.filter(active)
  if (open.some((a) => a.severity === 'critical')) return { label: 'Critical', tone: 'red' }
  if (open.some((a) => a.severity === 'high')) return { label: 'Elevated', tone: 'amber' }
  return { label: 'Normal', tone: 'green' }
}

export function agentStatus(alerts: SecurityAlert[], agentId: string): { open: number; worst: Severity | null } {
  const open = alerts.filter((a) => a.agentId === agentId && active(a))
  return { open: open.length, worst: open.length ? open.reduce((w, a) => (RANK[a.severity] < RANK[w] ? a.severity : w), 'low' as Severity) : null }
}

export function securityKpis(state: RecruitmentState): Kpi[] {
  const open = state.alerts.filter(active)
  const tickets = state.tickets.filter((t) => t.status !== 'resolved')
  const on = state.users.filter((u) => u.active)
  const agentsOn = Object.values(state.agentsOn).filter(Boolean).length
  return [
    { id: 'alerts', label: 'Open alerts', value: String(open.length), note: `${open.filter((a) => a.severity === 'critical' || a.severity === 'high').length} high or critical`, tone: 'blue', badge: threatLevel(state.alerts).label },
    { id: 'tickets', label: 'Open tickets', value: String(tickets.length), note: `${tickets.filter((t) => t.status === 'open').length} new · ${tickets.filter((t) => t.priority === 'High').length} high priority`, tone: 'lavender' },
    { id: 'users', label: 'People who can sign in', value: String(on.length), note: `${state.users.length - on.length} switched off · two-factor for all`, tone: 'teal' },
    { id: 'agents', label: 'AI agents watching', value: `${agentsOn} of ${Object.keys(state.agentsOn).length}`, note: 'Sign-ins, data, code and more', tone: 'lime' },
  ]
}

// ── Actions ──────────────────────────────────────────────────────────────

export type SecurityAction =
  | { type: 'setAlertStatus'; id: string; status: AlertStatus; by: Role; byName: string; at: string }
  | { type: 'toggleAgent'; id: string; by: Role; byName: string; at: string }
  | { type: 'setWatchSource'; id: string; value: string; by: Role; byName: string; at: string }
  | { type: 'inviteUser'; user: DirectoryUser; by: Role; byName: string; byEmail: string; at: string }
  | { type: 'updateUser'; id: string; role?: Role; active?: boolean; by: Role; byName: string; byEmail: string; at: string }
  | { type: 'resetMfa'; id: string; by: Role; byName: string; at: string }
  | { type: 'raiseTicket'; ticket: Ticket; at: string }
  | { type: 'replyTicket'; id: string; text: string; by: Role; byName: string; byEmail: string; at: string }
  | { type: 'setTicketStatus'; id: string; status: TicketStatus; by: Role; byName: string; at: string }

const TYPES = new Set<string>(['setAlertStatus', 'toggleAgent', 'setWatchSource', 'inviteUser', 'updateUser', 'resetMfa', 'raiseTicket', 'replyTicket', 'setTicketStatus'])
export const isSecurityAction = (a: { type: string }): a is SecurityAction => TYPES.has(a.type)

/** Why an invite can't go out; null when it can. */
export function inviteError(u: Pick<DirectoryUser, 'name' | 'email'>, users: DirectoryUser[]): string | null {
  const email = u.email.trim().toLowerCase()
  if (!u.name.trim()) return 'Add their name.'
  if (u.name.length > LIMITS.name) return `Names are ${LIMITS.name} characters at most.`
  if (!isEmail(email)) return 'Enter a work email address.'
  if (!COMPANY_DOMAINS.includes(email.split('@')[1]!)) return `Only ${COMPANY_DOMAINS.join(', ')} accounts can be added.`
  if (users.some((x) => x.email.toLowerCase() === email)) return 'That person is already in the CRM.'
  return null
}

/** Why IT can't change this account; null when it can. You never lock yourself out. */
export function userChangeError(target: DirectoryUser | undefined, byEmail: string, change: { role?: Role; active?: boolean }): string | null {
  if (!target) return 'No such person.'
  const self = target.email.toLowerCase() === byEmail.toLowerCase()
  if (self && change.active === false) return 'You can’t switch off your own account.'
  if (self && change.role && change.role !== target.role) return 'Ask another IT admin to change your own role.'
  return null
}

export function watchSourceError(s: WatchSource, value: string): string | null {
  const v = value.trim()
  if (!v) return 'Add a value.'
  if (s.kind === 'url' && !isSafeUrl(v)) return 'Use a full https:// address.'
  if (s.kind === 'github' && !/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(v)) return 'Use owner/repository, e.g. imforcecode/Talent-One-CRM.'
  if (v.length > LIMITS.short) return `${LIMITS.short} characters at most.`
  return null
}

const audit = (state: RecruitmentState, at: string, actor: string, action: string, target: string, level: AuditEntry['level'] = 'info'): RecruitmentState =>
  ({ ...state, audit: [{ id: `au-${at}-${state.audit.length + 1}`, at, actor, action, target, level }, ...state.audit] })

export function securityReducer(state: RecruitmentState, action: SecurityAction): RecruitmentState {
  switch (action.type) {
    case 'raiseTicket': {
      const t = action.ticket
      if (!t.subject.trim() || t.subject.length > LIMITS.subject || !t.messages[0]?.text.trim() || t.messages[0].text.length > LIMITS.message) return state
      return audit({ ...state, tickets: [t, ...state.tickets] }, action.at, t.from.name, 'Raised a ticket', `#${t.number} ${t.subject}`)
    }
    case 'replyTicket': {
      const t = state.tickets.find((x) => x.id === action.id)
      const text = action.text.trim()
      const owner = t?.from.email.toLowerCase() === action.byEmail.toLowerCase()
      const it = can(action.by, 'tickets.manage')
      if (!t || !text || text.length > LIMITS.message || (!it && !owner)) return state
      const status: TicketStatus = it ? (t.status === 'resolved' ? 'resolved' : 'waiting') : t.status === 'resolved' ? 'open' : t.status === 'waiting' ? 'in_progress' : t.status
      const next = { ...t, status, suggestion: it ? undefined : t.suggestion, messages: [...t.messages, { by: action.byName, it, at: action.at, text }] }
      return { ...state, tickets: state.tickets.map((x) => (x.id === t.id ? next : x)) }
    }
  }
  // Everything below is IT Admin only. The server checks the same.
  if (!can(action.by, action.type === 'setTicketStatus' ? 'tickets.manage' : 'admin.manage')) return state
  switch (action.type) {
    case 'setTicketStatus': {
      const t = state.tickets.find((x) => x.id === action.id)
      if (!t) return state
      return audit({ ...state, tickets: state.tickets.map((x) => (x.id === t.id ? { ...x, status: action.status } : x)) }, action.at, action.byName, `Ticket ${TICKET_STATUS_LABEL[action.status].toLowerCase()}`, `#${t.number}`)
    }
    case 'setAlertStatus': {
      const a = state.alerts.find((x) => x.id === action.id)
      if (!a) return state
      return audit({ ...state, alerts: state.alerts.map((x) => (x.id === a.id ? { ...x, status: action.status } : x)) }, action.at, action.byName, `Alert ${ALERT_STATUS_LABEL[action.status].toLowerCase()}`, a.title)
    }
    case 'toggleAgent': {
      const on = !state.agentsOn[action.id]
      return audit({ ...state, agentsOn: { ...state.agentsOn, [action.id]: on } }, action.at, action.byName, on ? 'Turned on agent' : 'Turned off agent', action.id, on ? 'info' : 'warning')
    }
    case 'setWatchSource': {
      const s = state.watchSources.find((x) => x.id === action.id)
      if (!s || watchSourceError(s, action.value)) return state
      return audit({ ...state, watchSources: state.watchSources.map((x) => (x.id === s.id ? { ...x, value: action.value.trim() } : x)) }, action.at, action.byName, 'Changed what agents watch', `${s.label}: ${action.value.trim()}`)
    }
    case 'inviteUser': {
      if (inviteError(action.user, state.users)) return state
      return audit({ ...state, users: [...state.users, { ...action.user, email: action.user.email.trim().toLowerCase() }] }, action.at, action.byName, 'Added a person', `${action.user.name} (${action.user.role})`)
    }
    case 'updateUser': {
      const u = state.users.find((x) => x.id === action.id)
      if (userChangeError(u, action.byEmail, action)) return state
      const next = { ...u!, ...(action.role ? { role: action.role } : {}), ...(action.active !== undefined ? { active: action.active } : {}) }
      const what = action.active === false ? 'Switched off account' : action.active === true ? 'Switched on account' : `Changed role to ${action.role}`
      return audit({ ...state, users: state.users.map((x) => (x.id === u!.id ? next : x)) }, action.at, action.byName, what, u!.name, action.active === false || action.role ? 'warning' : 'info')
    }
    case 'resetMfa': {
      const u = state.users.find((x) => x.id === action.id)
      if (!u) return state
      return audit(state, action.at, action.byName, 'Reset two-factor sign-in', u.name, 'warning')
    }
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "14:05" today, "Yesterday 14:05", else "13 Dec 14:05". */
export function whenLabel(at: string, today: string): string {
  const [d, time = ''] = at.split('T')
  if (d === today) return time
  const y = new Date(`${today}T00:00:00Z`); y.setUTCDate(y.getUTCDate() - 1)
  if (d === y.toISOString().slice(0, 10)) return `Yesterday ${time}`
  const [, m, day] = d!.split('-')
  return `${Number(day)} ${MONTHS[Number(m) - 1]} ${time}`.trim()
}
