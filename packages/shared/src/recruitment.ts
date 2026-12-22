// Recruitment state and the rules for changing it. Pure functions only, so the
// web and phone apps can each keep this state in React (useReducer) and share
// the logic. When the API exists, each action becomes an API call and the
// reducer applies the server's answer.

import { APPLICATIONS, CANDIDATES, JOBS, STAGES } from './recruitment-data'
import { CALLS, EVENTS, INTERVIEWS, MESSAGES, TASKS, TODAY, blankScorecard } from './comms-data'
import { initialHelpersOn, type HelperId } from './insights'
import { ME, SIGNATURE, senderName, type DraftInput, type SignatureParts } from './mail'
import type { NotifyKind } from './notifications'
import { findContact, formatNumber, phoneBook, type CallResult } from './dialler'
import { can } from './permissions'
import { LIMITS, cleanText, isEmail, phoneChars } from './limits'
import { searchItems } from './text-match'
import { CAMPAIGNS, CLIENTS, LEADS, SALES_CALLS, SALES_EVENTS, SALES_ME, SALES_MESSAGES, SALES_SIGNATURE, SALES_TASKS } from './sales-data'
import { isJobAction, jobsReducer, type JobAction } from './jobs'
import { isScoutAction, scoutReducer, type ScoutAction } from './scout'
import { isBoardAction, boardReducer, type BoardAction } from './leaderboard'
import { isSecurityAction, securityReducer, type AuditEntry, type SecurityAction, type SecurityAlert, type Ticket, type WatchSource } from './security'
import { AUDIT_LOG, SECURITY_AGENTS, SECURITY_ALERTS, TICKETS, WATCH_SOURCES } from './security-data'
import { DIRECTORY, type DirectoryUser } from './auth'
import { callLogForRole, callLogReducer, isCallLogAction, type CallLogAction, type CallLogEntry, type CallLogEvent, type Extension } from './call-records'
import { CALL_LOG, EXTENSIONS, EXT_BY_USER } from './call-records-data'
import { SLA_PROPOSALS, isSlaAction, slaReducer, type SlaAction, type SlaProposal } from './sla'
import { HR_EVENTS, HR_ME, HR_MESSAGES, HR_SIGNATURE, HR_TASKS, JOB_SIGNALS } from './scout-data'
import { IT_EVENTS, IT_ME, IT_MESSAGES, IT_SIGNATURE, IT_TASKS, MGMT_EVENTS, MGMT_ME, MGMT_MESSAGES, MGMT_SIGNATURE, MGMT_TASKS } from './office-data'
import { SALES_BOARD, isSalesAction, logToLinks, salesLinkLabel, salesReducer, type BoardEntry, type SalesAction } from './sales'
import type {
  Campaign, Client, JobSignal, Lead, Recipient, User,
  Application, CalendarEvent, CallRecord, Candidate, CandidateStatus, Interview, InterviewMode, Job, LinkRef,
  MailMessage, Recommendation, Role, SignatureImage, SignatureLink, ReplyDraft, Requirement, ScoreItem, StageId, Task,
} from './types'

export { STAGES }

export interface RecruitmentState {
  jobs: Job[]
  candidates: Candidate[]
  applications: Application[]
  messages: MailMessage[]
  events: CalendarEvent[]
  tasks: Task[]
  interviews: Interview[]
  calls: CallRecord[]
  leads: Lead[]
  clients: Client[]
  campaigns: Campaign[]
  /** Companies the job post scout found hiring. HR, Sales and managers only. */
  signals: JobSignal[]
  proposals: SlaProposal[]
  /** The Sales leaderboard. Managers can change it. */
  board: BoardEntry[]
  /** Support tickets: every one for IT Admin, only your own for everyone else. */
  tickets: Ticket[]
  /** IT Admin only: the control room. Empty for everyone else. */
  alerts: SecurityAlert[]
  agentsOn: Record<string, boolean>
  watchSources: WatchSource[]
  users: DirectoryUser[]
  audit: AuditEntry[]
  /** HR and managers only: every call on every extension. Empty for everyone else. */
  callLog: CallLogEntry[]
  extensions: Extension[]
  callLogHistory: CallLogEvent[]
  /** The signed-in person's mailbox address and user id. */
  me: Recipient
  userId: string
  helpersOn: Record<HelperId, boolean>
  account: AccountSettings
  /** Notification ids the user has seen. */
  readNotifications: string[]
}

/** The signed-in user's own settings (My account). */
export interface AccountSettings {
  signature: string
  signatureLinks: SignatureLink[]
  signatureImages: SignatureImage[]
  notify: Record<NotifyKind, boolean>
  /** Phone number shown to people you call. */
  callerId: string
}

export const initialRecruitmentState: RecruitmentState = {
  jobs: JOBS,
  candidates: CANDIDATES,
  applications: APPLICATIONS,
  messages: MESSAGES,
  events: EVENTS,
  tasks: TASKS,
  interviews: INTERVIEWS,
  calls: CALLS,
  leads: LEADS,
  clients: CLIENTS,
  campaigns: CAMPAIGNS,
  signals: JOB_SIGNALS,
  proposals: SLA_PROPOSALS,
  board: SALES_BOARD,
  tickets: TICKETS,
  alerts: SECURITY_ALERTS,
  agentsOn: Object.fromEntries(SECURITY_AGENTS.map((a) => [a.id, true])),
  watchSources: WATCH_SOURCES,
  users: DIRECTORY,
  audit: AUDIT_LOG,
  callLog: CALL_LOG,
  extensions: EXTENSIONS,
  callLogHistory: [],
  me: ME,
  userId: 'u-sne',
  helpersOn: initialHelpersOn,
  account: { signature: SIGNATURE.trim(), signatureLinks: [], signatureImages: [], notify: { email: true, interviews: true, tasks: true, calls: true, signals: true, proposals: true }, callerId: '+27 31 555 0100' },
  readNotifications: [],
}

/**
 * The starting state for whoever signed in. Each person sees their own
 * mailbox, calendar, tasks and calls; Sales also sees leads, clients and
 * campaigns. When the API exists, this is loaded from the server instead.
 */
export function initialStateFor(user: Pick<User, 'id' | 'name' | 'role' | 'title'> & { email: string }): RecruitmentState {
  const base = withoutAdmin(can(user.role, 'candidates.view') ? initialRecruitmentState : withoutCandidates(initialRecruitmentState), user)
  if (user.role === 'hr') {
    const signature = user.email === HR_ME.email ? HR_SIGNATURE : `Kind regards,\n${user.name}\n${user.title} · Talent One`
    return {
      ...base,
      me: { name: user.name, email: user.email },
      userId: user.id,
      messages: HR_MESSAGES,
      events: HR_EVENTS,
      tasks: HR_TASKS,
      calls: [],
      account: { ...base.account, signature, callerId: '+27 31 555 0130' },
    }
  }
  if (user.role === 'management' || user.role === 'it_admin') {
    const mgmt = user.role === 'management'
    const seedMe = mgmt ? MGMT_ME : IT_ME
    const signature = user.email === seedMe.email ? (mgmt ? MGMT_SIGNATURE : IT_SIGNATURE) : `Kind regards,\n${user.name}\n${user.title} · Talent One`
    return {
      ...base,
      me: { name: user.name, email: user.email },
      userId: user.id,
      messages: mgmt ? MGMT_MESSAGES : IT_MESSAGES,
      events: mgmt ? MGMT_EVENTS : IT_EVENTS,
      tasks: mgmt ? MGMT_TASKS : IT_TASKS,
      calls: [],
      account: { ...base.account, signature, callerId: mgmt ? '+27 31 555 0100' : '+27 31 555 0190' },
    }
  }
  if (user.role !== 'sales') return base
  const signature = user.email === SALES_ME.email ? SALES_SIGNATURE : `Kind regards,\n${user.name}\n${user.title} · Talent One`
  return {
    ...base,
    me: { name: user.name, email: user.email },
    userId: user.id,
    messages: SALES_MESSAGES,
    events: SALES_EVENTS,
    tasks: SALES_TASKS,
    calls: SALES_CALLS,
    interviews: [],
    account: { ...base.account, signature, callerId: '+27 31 555 0120' },
  }
}

/** Everyone but IT Admin: no control room, and only their own tickets. The server sends the same. */
function withoutAdmin(state: RecruitmentState, user: { role: Role; email: string }): RecruitmentState {
  const it = can(user.role, 'admin.manage')
  return {
    ...state,
    tickets: can(user.role, 'tickets.manage') ? state.tickets : state.tickets.filter((t) => t.from.email.toLowerCase() === user.email.toLowerCase()),
    alerts: it ? state.alerts : [],
    watchSources: it ? state.watchSources : [],
    users: it ? state.users : [],
    audit: it ? state.audit : [],
    callLog: callLogForRole(state.callLog, user.role),
    extensions: can(user.role, 'calls.records') ? state.extensions : [],
    callLogHistory: [],
  }
}

/**
 * The state with every candidate, CV and recruitment record taken out, for
 * roles that may not see them (HR, Sales). The server does the same before
 * it sends anything, so a changed app still can't get at them.
 */
export function withoutCandidates(state: RecruitmentState): RecruitmentState {
  const noCandidateLinks = <T extends { links: LinkRef[] }>(xs: T[]) => xs.filter((x) => !x.links.some((l) => l.kind === 'candidate' || l.kind === 'job'))
  return {
    ...state,
    candidates: [],
    applications: [],
    interviews: [],
    jobs: [],
    messages: noCandidateLinks(state.messages),
    events: noCandidateLinks(state.events).filter((e) => !e.interviewId),
    tasks: noCandidateLinks(state.tasks),
    calls: noCandidateLinks(state.calls),
  }
}

/** The signed-in person's signature, ready for compose. */
export function accountSignature(a: AccountSettings): SignatureParts {
  return { text: a.signature, links: a.signatureLinks, images: a.signatureImages }
}

export interface NewCandidate {
  name: string
  headline: string
  location: string
  email: string
  phone: string
  skills: string[]
}

/** What a recruiter can correct on a candidate's profile. */
export interface CandidateDetails extends NewCandidate {
  notice: string
  expectedSalary: string
}

export type RecruitmentAction =
  | { type: 'moveApplication'; applicationId: string; stage: StageId }
  | { type: 'toggleFavourite'; applicationId: string }
  | { type: 'addToJob'; candidateId: string; jobId: string }
  | { type: 'removeApplication'; applicationId: string }
  | { type: 'addCandidate'; candidate: NewCandidate; id: string; by: Role }
  | { type: 'updateCandidate'; candidateId: string; details: CandidateDetails; by: Role }
  | { type: 'attachCv'; candidateId: string; fileName: string; size: number; by: Role }
  | { type: 'recordConsent'; candidateId: string; by: Role }
  | { type: 'setCandidateStatus'; candidateId: string; status: CandidateStatus }
  | { type: 'setUnread'; messageId: string; unread: boolean }
  | { type: 'toggleFlag'; messageId: string }
  | { type: 'archiveMessage'; messageId: string }
  | { type: 'discardDraft'; messageId: string }
  | { type: 'sendReply'; messageId: string; body: string; id: string; at: string }
  | { type: 'saveDraft'; id: string; draft: DraftInput; at: string }
  | { type: 'sendMessage'; id: string; draft: DraftInput; at: string }
  | { type: 'deleteMessage'; messageId: string }
  | { type: 'restoreMessage'; messageId: string }
  | { type: 'toggleTask'; taskId: string }
  | { type: 'addTask'; task: NewTask; id: string }
  | { type: 'addEvent'; event: Omit<CalendarEvent, 'id'>; id: string; at: string; byName: string }
  | { type: 'scheduleInterview'; interview: NewInterview; id: string }
  | { type: 'saveScorecard'; interviewId: string; scorecard: ScoreItem[]; notes: string; recommendation: Recommendation }
  | { type: 'cancelInterview'; interviewId: string }
  | { type: 'saveCallNotes'; callId: string; notes: string }
  | { type: 'logCall'; call: NewCall; id: string }
  | { type: 'toggleHelper'; helperId: HelperId }
  | { type: 'recordCall'; result: CallResult }
  | { type: 'updateAccount'; changes: Partial<AccountSettings> }
  | { type: 'markNotificationsRead'; ids: string[] }
  | SalesAction
  | JobAction
  | ScoutAction
  | SlaAction
  | BoardAction
  | SecurityAction
  | CallLogAction

export interface NewTask {
  title: string
  due: string
  priority: Task['priority']
  links: LinkRef[]
}

export interface NewInterview {
  applicationId: string
  date: string
  start: string
  /** Minutes */
  length: number
  mode: InterviewMode
  where: string
  interviewers: string[]
}

export interface NewCall {
  direction: 'Outgoing' | 'Incoming'
  candidateId?: string
  contact: string
  number: string
  date: string
  time: string
  /** Minutes */
  minutes: number
  notes: string
}

const AVATAR_COLOURS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE185D']

export function initialsOf(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

export function recruitmentReducer(state: RecruitmentState, action: RecruitmentAction): RecruitmentState {
  if (isSalesAction(action)) return salesReducer(state, action)
  if (isJobAction(action)) return jobsReducer(state, action)
  if (isScoutAction(action)) return scoutReducer(state, action)
  if (isSlaAction(action)) return slaReducer(state, action)
  if (isBoardAction(action)) return boardReducer(state, action)
  if (isSecurityAction(action)) return securityReducer(state, action)
  if (isCallLogAction(action)) return callLogReducer(state, action)
  const own = action as OwnAction
  if (own.type === 'recordCall') return withCompanyLog(state, recordPersonal(state, own), own.result.setup.id)
  return recordPersonal(state, own)
}

/** Actions the sub-reducers above don't take. */
type OwnAction = Exclude<RecruitmentAction, SalesAction | JobAction | ScoutAction | SlaAction | BoardAction | SecurityAction | CallLogAction>

/** A call you make also lands on your extension in the company log, for whoever can see it. */
function withCompanyLog(before: RecruitmentState, after: RecruitmentState, callId: string): RecruitmentState {
  const call = after.calls.find((c) => c.id === callId)
  if (!call || before.calls.some((c) => c.id === callId) || !after.extensions.length) return after
  const ext = EXT_BY_USER[after.userId]
  const e = after.extensions.find((x) => x.ext === ext)
  if (!e) return after
  const [party, company] = call.contact.split(' · ')
  const entry: CallLogEntry = {
    id: `log-${call.id}`, date: call.date, time: call.time, ext: e.ext, staffName: e.name, department: e.department,
    direction: call.direction, party: party!, company, number: call.number,
    partyKind: call.links.some((l) => l.kind === 'client') ? 'client' : call.links.some((l) => l.kind === 'lead') ? 'lead' : 'unknown',
    duration: call.duration, recorded: call.recorded, tags: [], note: call.notes ? call.notes.slice(0, LIMITS.note) : '', flagged: false, archived: false,
  }
  return { ...after, callLog: [entry, ...after.callLog] }
}

function recordPersonal(state: RecruitmentState, action: OwnAction): RecruitmentState {
  switch (action.type) {
    case 'moveApplication':
      if (moveBlock(state, action.applicationId, action.stage)) return state
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.applicationId ? { ...a, stage: action.stage } : a)),
      }
    case 'toggleFavourite':
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.applicationId ? { ...a, favourite: !a.favourite } : a)),
      }
    case 'addToJob': {
      const exists = state.applications.some((a) => a.candidateId === action.candidateId && a.jobId === action.jobId)
      if (exists) return state
      const app: Application = {
        id: `ap-${action.candidateId}-${action.jobId}`,
        candidateId: action.candidateId,
        jobId: action.jobId,
        stage: 'sourced',
        next: 'Call to screen',
        favourite: false,
      }
      return { ...state, applications: [...state.applications, app] }
    }
    case 'removeApplication':
      return { ...state, applications: state.applications.filter((a) => a.id !== action.applicationId) }
    case 'addCandidate': {
      if (!can(action.by, 'candidates.add')) return state
      const c = safeCandidate(action.candidate)
      if (!c.name || emailTaken(state, c.email)) return state
      const candidate: Candidate = {
        id: action.id,
        name: c.name,
        initials: initialsOf(c.name),
        color: AVATAR_COLOURS[state.candidates.length % AVATAR_COLOURS.length]!,
        headline: c.headline,
        location: c.location,
        skills: c.skills,
        yearsExperience: 0,
        fit: {},
        why: {},
        phone: c.phone,
        email: c.email,
        status: 'Available',
        notice: 'Unknown',
        expectedSalary: 'Not captured',
        consentUntil: CONSENT_PENDING,
        cvFile: NO_CV,
        updated: 'Just now',
        history: [],
        activity: [{ id: 'new', text: 'Added manually', when: 'Just now' }],
      }
      return { ...state, candidates: [candidate, ...state.candidates] }
    }
    case 'updateCandidate': {
      if (!can(action.by, 'candidates.add')) return state
      const d = safeCandidate(action.details)
      if (!d.name || !d.email || emailTaken(state, d.email, action.candidateId)) return state
      return patchCandidate(state, action.candidateId, 'Details updated', () => ({
        ...d, initials: initialsOf(d.name),
        notice: cleanText(action.details.notice, LIMITS.short).trim() || 'Unknown',
        expectedSalary: cleanText(action.details.expectedSalary, LIMITS.short).trim() || 'Not captured',
      }))
    }
    case 'attachCv': {
      if (!can(action.by, 'candidates.add') || cvProblem(action.fileName, action.size)) return state
      const cvFile = cleanText(action.fileName, LIMITS.short)
      return patchCandidate(state, action.candidateId, `CV added: ${cvFile}`, () => ({ cvFile }))
    }
    case 'recordConsent': {
      if (!can(action.by, 'candidates.add')) return state
      const c = state.candidates.find((x) => x.id === action.candidateId)
      if (!c || hasConsent(c)) return state
      const next = patchCandidate(state, c.id, 'POPIA consent recorded', () => ({ consentUntil: monthYear(addDays(TODAY, 365)) }))
      return { ...next, applications: next.applications.map((a) => (a.candidateId === c.id && a.next === CONSENT_NEXT ? { ...a, next: 'Send to client' } : a)) }
    }
    case 'setCandidateStatus':
      return {
        ...state,
        candidates: state.candidates.map((c) => (c.id === action.candidateId ? { ...c, status: action.status } : c)),
      }
    case 'setUnread':
      return { ...state, messages: patch(state.messages, action.messageId, { unread: action.unread }) }
    case 'toggleFlag': {
      const m = state.messages.find((x) => x.id === action.messageId)
      return m ? { ...state, messages: patch(state.messages, m.id, { flagged: !m.flagged }) } : state
    }
    case 'archiveMessage':
      return { ...state, messages: patch(state.messages, action.messageId, { folder: 'archive', unread: false }) }
    case 'discardDraft':
      return { ...state, messages: patch(state.messages, action.messageId, { draft: undefined }) }
    case 'sendReply': {
      const m = state.messages.find((x) => x.id === action.messageId)
      if (!m) return state
      const draft: DraftInput = {
        to: [{ name: senderName(m), email: m.fromEmail }], cc: [], attachments: [], links: m.links, replyToId: m.id,
        subject: /^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`, body: action.body,
      }
      return recruitmentReducer(state, { type: 'sendMessage', id: action.id, draft, at: action.at })
    }
    case 'saveDraft':
    case 'sendMessage': {
      const d = action.draft
      const original = d.replyToId ? state.messages.find((x) => x.id === d.replyToId) : undefined
      const sending = action.type === 'sendMessage'
      const msg: MailMessage = {
        id: action.id,
        folder: sending ? 'sent' : 'drafts',
        from: state.me.name,
        fromEmail: state.me.email,
        to: d.to,
        cc: d.cc,
        attachments: d.attachments,
        subject: d.subject.trim(),
        at: action.at,
        body: d.body,
        unread: false,
        flagged: false,
        category: original?.category ?? (d.to.some((r) => state.candidates.some((c) => c.email === r.email)) ? 'Candidate' : 'Client'),
        links: d.links,
        replyToId: d.replyToId,
        signatureImages: d.signatureImages?.length ? d.signatureImages : undefined,
      }
      let messages = [msg, ...state.messages.filter((x) => x.id !== action.id)]
      if (sending && original && !/^fw/i.test(d.subject)) {
        messages = patch(messages, original.id, { draft: undefined, unread: false, repliedAt: action.at })
      }
      const next = { ...state, messages }
      return sending ? logToLinks(next, d.links, 'email', `Email sent: ${msg.subject || '(no subject)'}`, `${msg.id}-log`, action.at, state.me.name) : next
    }
    case 'deleteMessage': {
      const m = state.messages.find((x) => x.id === action.messageId)
      if (!m) return state
      if (m.folder === 'trash') return { ...state, messages: state.messages.filter((x) => x.id !== m.id) }
      return { ...state, messages: patch(state.messages, m.id, { folder: 'trash', trashedFrom: m.folder, unread: false }) }
    }
    case 'restoreMessage': {
      const m = state.messages.find((x) => x.id === action.messageId)
      if (!m || m.folder !== 'trash') return state
      return { ...state, messages: patch(state.messages, m.id, { folder: m.trashedFrom ?? 'inbox', trashedFrom: undefined }) }
    }
    case 'toggleTask': {
      const t = state.tasks.find((x) => x.id === action.taskId)
      return t ? { ...state, tasks: patch(state.tasks, t.id, { done: !t.done }) } : state
    }
    case 'addTask':
      return { ...state, tasks: [...state.tasks, { id: action.id, done: false, ...action.task, title: action.task.title.trim() }] }
    case 'scheduleInterview': {
      const n = action.interview
      const app = state.applications.find((a) => a.id === n.applicationId)
      if (!app) return state
      const candidate = state.candidates.find((c) => c.id === app.candidateId)
      const job = state.jobs.find((j) => j.id === app.jobId)
      const end = addMinutes(n.start, n.length)
      const interview: Interview = {
        id: action.id, applicationId: app.id, candidateId: app.candidateId, jobId: app.jobId,
        date: n.date, start: n.start, end, mode: n.mode, where: n.where, interviewers: n.interviewers,
        status: 'Scheduled', scorecard: blankScorecard(), notes: '',
      }
      const event: CalendarEvent = {
        id: `e-${action.id}`, date: n.date, start: n.start, end, kind: 'interview',
        title: `Interview · ${job?.title ?? ''}`, with: candidate?.name ?? '', where: n.where,
        links: [{ kind: 'candidate', id: app.candidateId }, { kind: 'job', id: app.jobId }], interviewId: action.id,
      }
      const before = stageIndex(app.stage) < stageIndex('interview')
      return {
        ...state,
        interviews: [...state.interviews, interview],
        events: [...state.events, event],
        applications: patch(state.applications, app.id, {
          stage: before ? 'interview' : app.stage,
          next: `${shortDay(n.date)} ${n.start} · ${n.mode === 'Teams' ? 'Teams' : n.mode.toLowerCase()}`,
        }),
        candidates: candidate && candidate.status === 'Available'
          ? patch(state.candidates, candidate.id, { status: 'Interviewing' }) : state.candidates,
      }
    }
    case 'saveScorecard': {
      const iv = state.interviews.find((x) => x.id === action.interviewId)
      if (!iv) return state
      const app = state.applications.find((a) => a.id === iv.applicationId)
      let applications = state.applications
      if (app) {
        if (action.recommendation === 'Advance') {
          // Without consent they stay at Interview until it's recorded.
          const blocked = moveBlock(state, app.id, 'submitted')
          applications = patch(applications, app.id, {
            stage: !blocked && stageIndex(app.stage) < stageIndex('submitted') ? 'submitted' : app.stage,
            next: blocked ? CONSENT_NEXT : 'Send to client',
          })
        } else {
          applications = patch(applications, app.id, { next: action.recommendation === 'Hold' ? 'On hold after interview' : 'Not progressing' })
        }
      }
      return {
        ...state,
        applications,
        interviews: patch(state.interviews, iv.id, {
          status: 'Completed', scorecard: action.scorecard, notes: action.notes.trim(), recommendation: action.recommendation,
        }),
      }
    }
    case 'cancelInterview':
      return {
        ...state,
        interviews: patch(state.interviews, action.interviewId, { status: 'Cancelled' }),
        events: state.events.filter((e) => e.interviewId !== action.interviewId),
      }
    case 'saveCallNotes':
      return { ...state, calls: patch(state.calls, action.callId, { notes: action.notes }) }
    case 'logCall': {
      const c = action.call
      const call: CallRecord = {
        id: action.id, direction: c.direction, contact: c.contact.trim(), number: c.number.trim(),
        date: c.date, time: c.time, duration: Math.max(0, Math.round(c.minutes * 60)),
        links: c.candidateId ? [{ kind: 'candidate', id: c.candidateId }] : findContact(c.number, phoneBookFor(state))?.links ?? [],
        recorded: false, notes: c.notes.trim(),
      }
      const logged = { ...state, calls: [call, ...state.calls] }
      return logToLinks(logged, call.links, 'call', `${call.direction} call logged${call.notes ? `: ${call.notes}` : ''}`, `${call.id}-log`, `${c.date}T${c.time}`, state.me.name)
    }
    case 'recordCall': {
      const r = action.result
      if (state.calls.some((c) => c.id === r.setup.id)) return state
      const contact = findContact(r.setup.number, phoneBookFor(state))
      const call: CallRecord = {
        id: r.setup.id,
        direction: !r.answered && r.setup.direction === 'Incoming' ? 'Missed' : r.setup.direction,
        contact: r.setup.name || contact?.name || formatNumber(r.setup.number),
        number: r.setup.number,
        date: r.at.slice(0, 10),
        time: r.at.slice(11, 16),
        duration: r.answered ? r.duration : 0,
        links: contact?.links ?? [],
        recorded: r.answered && r.recorded,
        notes: r.notes.trim() || (r.answered ? '' : r.setup.direction === 'Outgoing' ? 'No answer.' : ''),
      }
      const logged = { ...state, calls: [call, ...state.calls] }
      const what = call.direction === 'Missed' ? 'Missed call' : `${call.direction} call, ${Math.max(1, Math.round(call.duration / 60))} min${call.notes ? `: ${call.notes}` : ''}`
      return logToLinks(logged, call.links, 'call', what, `${call.id}-log`, r.at, state.me.name)
    }
    case 'addEvent': {
      const e = action.event
      if (!e.title.trim() || !e.date || !e.start) return state
      const event: CalendarEvent = { ...e, id: action.id, title: e.title.trim() }
      const logged = { ...state, events: [...state.events, event] }
      return logToLinks(logged, e.links, 'meeting', `Booked: ${event.title} on ${dayLabel(e.date)} at ${e.start}`, `${action.id}-log`, action.at, action.byName)
    }
    case 'toggleHelper':
      return { ...state, helpersOn: { ...state.helpersOn, [action.helperId]: !state.helpersOn[action.helperId] } }
    case 'updateAccount':
      return { ...state, account: { ...state.account, ...action.changes } }
    case 'markNotificationsRead':
      return { ...state, readNotifications: [...new Set([...state.readNotifications, ...action.ids])] }
  }
}

function patch<T extends { id: string }>(list: T[], id: string, changes: Partial<T>): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...changes } : x))
}

function patchCandidate(state: RecruitmentState, id: string, what: string, fn: (c: Candidate) => Partial<Candidate>): RecruitmentState {
  return {
    ...state,
    candidates: state.candidates.map((c) => (c.id === id
      ? { ...c, ...fn(c), updated: 'Just now', activity: [{ id: `a-${c.activity.length}-${what}`, text: what, when: 'Just now' }, ...c.activity] } : c)),
  }
}

function safeCandidate(raw: NewCandidate): NewCandidate {
  return {
    name: cleanText(raw.name, LIMITS.name).trim(), headline: cleanText(raw.headline, LIMITS.short).trim(), location: cleanText(raw.location, LIMITS.short).trim(),
    email: isEmail(raw.email.trim()) ? raw.email.trim() : '', phone: phoneChars(raw.phone).trim(),
    skills: raw.skills.slice(0, 30).map((s) => cleanText(s, 40).trim()).filter(Boolean),
  }
}

// ---------------------------------------------------------------------------
// Candidate rules: consent, duplicates and CV files

const CONSENT_PENDING = 'Consent request sent'
const CONSENT_NEXT = 'Get POPIA consent first'
export const NO_CV = 'No CV yet'

/** Whether the candidate has given POPIA consent to share their details with clients. */
export const hasConsent = (c: Candidate): boolean => c.consentUntil !== CONSENT_PENDING

/** Why an application can't move to a stage, or null when it can. */
export function moveBlock(state: RecruitmentState, applicationId: string, stage: StageId): string | null {
  if (stage !== 'submitted' && stage !== 'placed') return null
  const app = state.applications.find((a) => a.id === applicationId)
  const c = app && state.candidates.find((x) => x.id === app.candidateId)
  if (!c || hasConsent(c)) return null
  return `${c.name} hasn't given POPIA consent yet, so they can't go to a client. Record their consent on their profile first.`
}

/** The candidate already using this email address, if any. */
export function emailTaken(state: RecruitmentState, email: string, exceptId?: string): Candidate | undefined {
  const e = email.trim().toLowerCase()
  return e ? state.candidates.find((c) => c.id !== exceptId && c.email.toLowerCase() === e) : undefined
}

/** "PLC, welding" → ["PLC", "welding"] */
export const splitSkills = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean)

export const CV_TYPES = ['.pdf', '.doc', '.docx']
export const CV_MAX_BYTES = 10 * 1024 * 1024

/** Why a file can't be used as a CV, or null when it can. */
export function cvProblem(fileName: string, size: number): string | null {
  if (!CV_TYPES.some((t) => fileName.toLowerCase().endsWith(t))) return 'Choose a PDF or Word file.'
  if (size > CV_MAX_BYTES) return 'That file is over 10 MB. Choose a smaller one.'
  if (size === 0) return 'That file is empty.'
  return null
}

function stageIndex(id: StageId): number {
  return STAGES.findIndex((s) => s.id === id)
}

// ---------------------------------------------------------------------------
// Read helpers

export function stageLabel(id: StageId): string {
  return STAGES.find((s) => s.id === id)?.label ?? id
}

export function stageColor(id: StageId): string {
  return STAGES.find((s) => s.id === id)?.color ?? '#9C9991'
}

export const CANDIDATE_STATUSES: CandidateStatus[] = ['Available', 'Interviewing', 'Placed', 'Not looking']

export const STATUS_TONE: Record<CandidateStatus, 'green' | 'amber' | 'lavender' | 'neutral'> = {
  Available: 'green',
  Interviewing: 'amber',
  Placed: 'lavender',
  'Not looking': 'neutral',
}

export function filterCandidates(
  candidates: Candidate[],
  { query = '', status }: { query?: string; status?: CandidateStatus | 'All' },
): Candidate[] {
  const inStatus = candidates.filter((c) => !status || status === 'All' || c.status === status)
  return searchItems(inStatus, query, (c) => [c.name, c.headline, c.location, c.email, ...c.skills])
}

/** Whether a candidate meets each of a job's requirements, judged from their skills and headline. */
export function requirementChecks(candidate: Candidate, job: Job): { requirement: Requirement; met: boolean }[] {
  const text = [candidate.headline, ...candidate.skills].join(' ').toLowerCase()
  return job.requirements.map((r) => ({ requirement: r, met: r.keywords.some((k) => text.includes(k.toLowerCase())) }))
}

export function applicationsForCandidate(state: RecruitmentState, candidateId: string) {
  return state.applications
    .filter((a) => a.candidateId === candidateId)
    .map((a) => ({ application: a, job: state.jobs.find((j) => j.id === a.jobId)! }))
}

export function applicationsForJob(state: RecruitmentState, jobId: string) {
  return state.applications
    .filter((a) => a.jobId === jobId)
    .map((a) => ({ application: a, candidate: state.candidates.find((c) => c.id === a.candidateId)! }))
}

/** Board columns: every stage with its applications, optionally for one job. */
export function boardColumns(state: RecruitmentState, jobId?: string) {
  const apps = state.applications.filter((a) => !jobId || a.jobId === jobId)
  return STAGES.map((stage) => ({
    stage,
    items: apps
      .filter((a) => a.stage === stage.id)
      .map((a) => ({
        application: a,
        candidate: state.candidates.find((c) => c.id === a.candidateId)!,
        job: state.jobs.find((j) => j.id === a.jobId)!,
      })),
  }))
}

export function stageCounts(state: RecruitmentState, jobId: string): Record<StageId, number> {
  const counts = { sourced: 0, screened: 0, interview: 0, submitted: 0, placed: 0 } as Record<StageId, number>
  for (const a of state.applications) if (a.jobId === jobId) counts[a.stage]++
  return counts
}

// ---------------------------------------------------------------------------
// Dates. Plain YYYY-MM-DD strings, computed in UTC so time zones never shift a day.

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function toDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!))
}

function toIso(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toIso(d)
}

export function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(h! * 60 + m! + minutes, 23 * 60 + 59)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** Monday to Sunday of the week holding this date. */
export function weekOf(iso: string): string[] {
  const offset = (toDate(iso).getUTCDay() + 6) % 7
  const monday = addDays(iso, -offset)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export function shortDay(iso: string): string {
  return DAY_NAMES[toDate(iso).getUTCDay()]!
}

export function dayNumber(iso: string): number {
  return toDate(iso).getUTCDate()
}

/** "Wed 16 Dec" */
export function dayLabel(iso: string): string {
  const d = toDate(iso)
  return `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** "Dec 2027" */
function monthYear(iso: string): string {
  const d = toDate(iso)
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "Today", "Tomorrow", "Yesterday", or "Wed 16 Dec". */
export function relativeDay(iso: string, today: string): string {
  if (iso === today) return 'Today'
  if (iso === addDays(today, 1)) return 'Tomorrow'
  if (iso === addDays(today, -1)) return 'Yesterday'
  return dayLabel(iso)
}

/** Mail list time: "08:12" today, otherwise "Yesterday" or "11 Dec". */
export function mailTime(at: string, today: string): string {
  const day = at.slice(0, 10)
  if (day === today) return at.slice(11, 16)
  if (day === addDays(today, -1)) return 'Yesterday'
  const d = toDate(day)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** 754 → "12:34" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** 754 → "12 min", 40 → "40 sec" */
export function durationLabel(seconds: number): string {
  if (seconds <= 0) return 'No answer'
  return seconds < 60 ? `${seconds} sec` : `${Math.round(seconds / 60)} min`
}

// ---------------------------------------------------------------------------
// Inbox, calendar, interviews and calls

export function linkLabel(state: RecruitmentState, link: LinkRef): string {
  const sales = salesLinkLabel(state, link)
  if (sales) return sales
  if (link.kind === 'candidate') return state.candidates.find((c) => c.id === link.id)?.name ?? 'Candidate'
  const job = state.jobs.find((j) => j.id === link.id)
  return job ? `${job.title} · ${job.client}` : 'Job'
}

export function unreadCount(state: RecruitmentState): number {
  return state.messages.filter((m) => m.folder === 'inbox' && m.unread).length
}

export const CATEGORY_TONE: Record<MailMessage['category'], 'blue' | 'teal' | 'neutral'> = {
  Client: 'blue',
  Candidate: 'teal',
  Internal: 'neutral',
}

export const EVENT_COLOURS: Record<CalendarEvent['kind'], string> = {
  call: '#0F766E',
  interview: '#B45309',
  review: '#6D28D9',
  client: '#1D4ED8',
  admin: '#8A877F',
}

export function eventsOn(state: RecruitmentState, date: string): CalendarEvent[] {
  return state.events.filter((e) => e.date === date).sort((a, b) => a.start.localeCompare(b.start))
}

/** Calendar entries that overlap a time, so nobody gets double-booked. */
export function clashesAt(state: RecruitmentState, date: string, start: string, length: number): CalendarEvent[] {
  if (!date || !/^\d\d:\d\d$/.test(start) || !(length > 0)) return []
  const end = addMinutes(start, length)
  return eventsOn(state, date).filter((e) => e.start < end && e.end > start)
}

/** "Interview · Senior Millwright with Lethabo Molefe, 11:00–12:00" */
export const clashText = (e: CalendarEvent) => `${e.title}${e.with ? ` with ${e.with}` : ''}, ${e.start}–${e.end}`

/** The first of these start times with nothing in the calendar, or the first one if the day is full. */
export function firstFreeStart<T extends string>(state: RecruitmentState, date: string, length: number, times: readonly T[]): T {
  return times.find((t) => clashesAt(state, date, t, length).length === 0) ?? times[0]!
}

export function taskGroups(tasks: Task[], today: string) {
  const open = tasks.filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due) || (a.priority === 'High' ? -1 : 1))
  return [
    { label: 'Overdue', tasks: open.filter((t) => t.due < today) },
    { label: 'Today', tasks: open.filter((t) => t.due === today) },
    { label: 'Coming up', tasks: open.filter((t) => t.due > today) },
    { label: 'Done', tasks: tasks.filter((t) => t.done) },
  ].filter((g) => g.tasks.length > 0)
}

export function interviewParts(state: RecruitmentState, iv: Interview) {
  return {
    candidate: state.candidates.find((c) => c.id === iv.candidateId)!,
    job: state.jobs.find((j) => j.id === iv.jobId)!,
  }
}

/** Upcoming first (soonest first), then past (latest first). */
export function splitInterviews(state: RecruitmentState, today: string) {
  const key = (i: Interview) => `${i.date} ${i.start}`
  return {
    upcoming: state.interviews.filter((i) => i.status === 'Scheduled' && i.date >= today).sort((a, b) => key(a).localeCompare(key(b))),
    toScore: state.interviews.filter((i) => i.status === 'Scheduled' && i.date < today),
    past: state.interviews.filter((i) => i.status !== 'Scheduled').sort((a, b) => key(b).localeCompare(key(a))),
  }
}

export function averageScore(scorecard: ScoreItem[]): number | null {
  const scored = scorecard.filter((s) => s.score > 0)
  if (scored.length === 0) return null
  return Math.round((scored.reduce((n, s) => n + s.score, 0) / scored.length) * 10) / 10
}

/** Applications that can be booked for an interview (not yet placed). */
export function bookableApplications(state: RecruitmentState) {
  return state.applications
    .filter((a) => a.stage !== 'placed')
    .map((a) => ({
      application: a,
      candidate: state.candidates.find((c) => c.id === a.candidateId)!,
      job: state.jobs.find((j) => j.id === a.jobId)!,
    }))
    .filter((x) => x.candidate && x.job && x.job.status === 'Open')
}

export const RECOMMENDATIONS: Recommendation[] = ['Advance', 'Hold', 'Decline']
export const INTERVIEW_MODES: InterviewMode[] = ['Teams', 'On site', 'Phone']

/** The current transcript line for a playback position. */
export function lineAt(transcript: { at: number }[], seconds: number): number {
  let index = -1
  transcript.forEach((l, i) => { if (l.at <= seconds) index = i })
  return index
}

/** Inbox messages with a drafted reply, as the dashboard card shows them. */
export function replyDrafts(state: RecruitmentState, today: string): (ReplyDraft & { messageId: string })[] {
  return state.messages
    .filter((m) => m.folder === 'inbox' && m.draft)
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((m) => ({
      id: m.id, messageId: m.id, from: m.from.split(' · ').pop()!, subject: m.subject,
      received: mailTime(m.at, today), preview: m.body.split('\n').filter(Boolean)[1] ?? m.body, draft: m.draft!,
    }))
}

/** Everyone you can call: candidates, plus the contacts of leads and clients. */
export function phoneBookFor(state: RecruitmentState) {
  return phoneBook(state.candidates, state.leads, state.clients, state.calls)
}
