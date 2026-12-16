// The bell: what needs the recruiter's attention, worked out from the CRM's
// own data. Each kind can be switched off in My account.

import { addDays } from './recruitment'
import type { RecruitmentState } from './recruitment'
import { senderName } from './mail'

export type NotifyKind = 'email' | 'interviews' | 'tasks' | 'calls'

export const NOTIFY_KINDS: { kind: NotifyKind; label: string; detail: string }[] = [
  { kind: 'email', label: 'New emails', detail: 'Unread messages in your Inbox' },
  { kind: 'interviews', label: 'Interviews', detail: 'Interviews on your calendar today' },
  { kind: 'tasks', label: 'Tasks', detail: 'Tasks due today or overdue' },
  { kind: 'calls', label: 'Calls', detail: 'Missed calls and new call summaries' },
]

export interface AppNotification {
  id: string
  kind: NotifyKind
  title: string
  detail: string
  /** What to open: a candidate, message, interview, call or the task list. */
  target: { kind: 'message' | 'interview' | 'call' | 'tasks'; id?: string }
}

export function notificationsFor(state: RecruitmentState, today: string): AppNotification[] {
  const on = state.account.notify
  const list: AppNotification[] = []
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
  if (on.calls) {
    const since = addDays(today, -1)
    for (const c of state.calls.filter((x) => x.date >= since)) {
      if (c.direction === 'Missed') list.push({ id: `n-${c.id}`, kind: 'calls', title: `Missed call from ${c.contact.split(' · ')[0]}`, detail: `${c.date === today ? 'Today' : 'Yesterday'} at ${c.time}`, target: { kind: 'call', id: c.id } })
      else if (c.summary) list.push({ id: `n-sum-${c.id}`, kind: 'calls', title: 'Call summary ready', detail: c.contact, target: { kind: 'call', id: c.id } })
    }
  }
  return list
}

export const unreadCount = (state: RecruitmentState, today: string) =>
  notificationsFor(state, today).filter((n) => !state.readNotifications.includes(n.id)).length
