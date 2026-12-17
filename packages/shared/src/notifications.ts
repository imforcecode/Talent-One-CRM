// The bell: what needs the recruiter's attention, worked out from the CRM's
// own data. Each kind can be switched off in My account.

import { addDays } from './recruitment'
import type { RecruitmentState } from './recruitment'
import { senderName } from './mail'
import { overdue } from './sales'
import { can } from './permissions'
import { signalNotifications } from './scout'
import { slaInbox } from './sla'
import type { Role } from './types'

export type NotifyKind = 'email' | 'interviews' | 'tasks' | 'calls' | 'signals' | 'proposals'

export const NOTIFY_KINDS: { kind: NotifyKind; label: string; detail: string }[] = [
  { kind: 'email', label: 'New emails', detail: 'Unread messages in your Inbox' },
  { kind: 'interviews', label: 'Interviews', detail: 'Interviews on your calendar today' },
  { kind: 'tasks', label: 'Tasks', detail: 'Tasks due today or overdue' },
  { kind: 'calls', label: 'Calls', detail: 'Missed calls and new call summaries' },
  { kind: 'signals', label: 'Companies hiring', detail: 'Job posts the scout finds online (HR, Sales)' },
  { kind: 'proposals', label: 'SLA proposals', detail: 'Proposals to approve, and approvals on yours' },
]

/** Which kinds each role can turn on in My account. */
export function notifyKindsFor(role: Role) {
  return NOTIFY_KINDS.filter((k) =>
    (k.kind !== 'signals' || can(role, 'signals.view')) &&
    (k.kind !== 'interviews' || can(role, 'candidates.view')) &&
    (k.kind !== 'proposals' || can(role, 'sla.create') || can(role, 'sla.approve')))
}

export interface AppNotification {
  id: string
  kind: NotifyKind
  title: string
  detail: string
  /** What to open: a candidate, message, interview, call or the task list. */
  target: { kind: 'message' | 'interview' | 'call' | 'tasks' | 'lead' | 'signal'; id?: string }
}

export function notificationsFor(state: RecruitmentState, today: string, role?: Role): AppNotification[] {
  const on = state.account.notify
  const list: AppNotification[] = []
  // Companies hiring come first: they're worth most when they're fresh.
  if (on.signals && role && can(role, 'signals.view')) {
    for (const n of signalNotifications(state)) list.push({ id: n.id, kind: 'signals', title: n.title, detail: n.detail, target: { kind: 'signal', id: n.signalId } })
  }
  if (on.proposals && role) {
    for (const p of slaInbox(state, role, state.me.name)) {
      const title = p.status === 'pending' ? `Approve SLA: ${p.company}` : p.status === 'approved' ? `SLA approved: ${p.company}` : `Changes asked on SLA: ${p.company}`
      const detail = p.status === 'pending' ? `From ${p.createdBy} · ${p.terms.feePct}% fee · ${p.terms.headcount} hires` : `${p.reviewedBy ?? ''}${p.reviewNote ? `: ${p.reviewNote}` : ''}`
      list.push({ id: `n-sla-${p.id}-${p.status}-${p.version}`, kind: 'proposals', title, detail, target: { kind: 'lead', id: p.leadId } })
    }
  }
  if (on.email) {
    for (const m of state.messages.filter((x) => x.folder === 'inbox' && x.unread)) {
      list.push({ id: `n-${m.id}`, kind: 'email', title: `Email from ${senderName(m)}`, detail: m.subject, target: { kind: 'message', id: m.id } })
    }
  }
  if (on.interviews) {
    for (const iv of state.interviews.filter((x) => x.status === 'Scheduled' && x.date === today)) {
      const cand = state.candidates.find((c) => c.id === iv.candidateId)
      const job = state.jobs.find((j) => j.id === iv.jobId)
      list.push({ id: `n-${iv.id}`, kind: 'interviews', title: `Interview at ${iv.start}`, detail: `${cand?.name ?? 'Candidate'} · ${job?.title ?? ''}`, target: { kind: 'interview', id: iv.id } })
    }
  }
  if (on.tasks) {
    const due = state.tasks.filter((t) => !t.done && t.due <= today)
    if (due.length) {
      const overdue = due.filter((t) => t.due < today).length
      list.push({
        id: `n-tasks-${today}-${due.length}`, kind: 'tasks',
        title: `${due.length} task${due.length === 1 ? '' : 's'} due`, detail: overdue ? `${overdue} overdue · ${due[0]!.title}` : due[0]!.title,
        target: { kind: 'tasks' },
      })
    }
  }
  if (on.tasks) {
    // Sales: leads handed over today, and next steps that slipped.
    for (const l of state.leads.filter((x) => x.ownerId === state.userId && x.stage === 'new' && x.createdAt === today && x.handedOverBy)) {
      list.push({ id: `n-new-${l.id}`, kind: 'tasks', title: `New lead from ${l.handedOverBy}`, detail: `${l.company} · ${l.roles}`, target: { kind: 'lead', id: l.id } })
    }
    for (const l of state.leads.filter((x) => x.ownerId === state.userId && overdue(x, today))) {
      list.push({ id: `n-due-${l.id}-${l.nextDue}`, kind: 'tasks', title: `Follow-up overdue: ${l.company}`, detail: `${l.nextStep} · was due ${l.nextDue}`, target: { kind: 'lead', id: l.id } })
    }
  }
  if (on.calls) {
    const since = addDays(today, -1)
    for (const c of state.calls.filter((x) => x.date >= since)) {
      if (c.direction === 'Missed') list.push({ id: `n-${c.id}`, kind: 'calls', title: `Missed call from ${c.contact.split(' · ')[0]}`, detail: `${c.date === today ? 'Today' : 'Yesterday'} at ${c.time}`, target: { kind: 'call', id: c.id } })
      else if (c.summary) list.push({ id: `n-sum-${c.id}`, kind: 'calls', title: 'Call summary ready', detail: c.contact, target: { kind: 'call', id: c.id } })
    }
  }
  return list
}

export const unreadCount = (state: RecruitmentState, today: string, role?: Role) =>
  notificationsFor(state, today, role).filter((n) => !state.readNotifications.includes(n.id)).length

