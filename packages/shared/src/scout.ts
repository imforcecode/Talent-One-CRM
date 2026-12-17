// Job post scout. An AI agent watches the web and social media for companies
// posting jobs, and tells HR and Sales straight away: who is hiring, who to
// contact, and what to say. One tap hands the company to Sales as a lead.
//
// How it runs in production (server side; the apps only show the results):
// 1. Every 10 minutes a worker collects new posts from sources we're allowed
//    to use: job board feeds and partner APIs, company careers pages and their
//    ATS feeds, business news, and LinkedIn, Facebook and X through their
//    official APIs or a licensed data provider. Those sites forbid scraping,
//    so it never logs in or scrapes them.
// 2. Gemini reads each post and pulls out the company, roles, headcount, place
//    and any named contact. Repeats of the same job are merged; a repost is
//    marked urgent.
// 3. The company's public business contact is looked up (careers page,
//    company contact page, the post itself). Only work details are kept,
//    with where they came from, as POPIA requires; anyone can ask to be removed.
// 4. The talent pool is matched on the server. HR gets only the count, never
//    the CVs.
// 5. GPT writes the call opener and the email. Nothing is sent without a person.
// 6. The signal is pushed to HR and Sales at once: in-app, phone push
//    notification and desktop notification.

import { can } from './permissions'
import type { RecruitmentState } from './recruitment'
import { firstNameOf, randCompact, repOf, type NewLead } from './sales'
import { SALES_ME, SALES_TEAM, type SalesRep } from './sales-data'
import type { JobSignal, Kpi, Lead, MailMessage, Role, SignalSource, SignalStatus } from './types'

export type ScoutAction =
  | { type: 'signalArrived'; signal: JobSignal; at: string }
  | { type: 'contactSignal'; signalId: string; via: 'call' | 'email'; at: string; by: Role; byName: string }
  | { type: 'handSignalToSales'; signalId: string; leadId: string; ownerId: string; at: string; by: Role; byName: string }
  | { type: 'dismissSignal'; signalId: string; reason: string; at: string; by: Role; byName: string }
  | { type: 'reopenSignal'; signalId: string; by: Role }
  | { type: 'handSignalsToSales'; items: BulkItem[]; note: string; mailIds: Record<string, string>; at: string; by: Role; byName: string }

/** One company in a bulk handoff: which lead it becomes, and which rep gets it. */
export interface BulkItem { signalId: string; leadId: string; ownerId: string }

const TYPES = new Set<string>(['signalArrived', 'contactSignal', 'handSignalToSales', 'dismissSignal', 'reopenSignal', 'handSignalsToSales'])
export const isScoutAction = (a: { type: string }): a is ScoutAction => TYPES.has(a.type)

export const SIGNAL_VIEWS = ['New', 'Urgent', 'Contacted', 'Handed to Sales', 'Dismissed', 'All'] as const
export type SignalView = (typeof SIGNAL_VIEWS)[number]

export const SIGNAL_SOURCES: SignalSource[] = ['LinkedIn', 'Facebook', 'X', 'Company website', 'Job board', 'News']

export const STATUS_LABEL: Record<SignalStatus, string> = { new: 'New', contacted: 'Contacted', handed: 'With Sales', dismissed: 'Dismissed' }
export const STATUS_TONE: Record<SignalStatus, 'blue' | 'amber' | 'green' | 'neutral'> = { new: 'blue', contacted: 'amber', handed: 'green', dismissed: 'neutral' }

/** Rough fee per placement, for the lead's expected value. */
const FEE_PER_HIRE = 38_000
/** Sales rep who gets HR's handoffs unless someone else is picked. */
export const DEFAULT_SALES_OWNER = 'u-kabelo'

function patch(state: RecruitmentState, id: string, fn: (s: JobSignal) => JobSignal): RecruitmentState {
  return { ...state, signals: state.signals.map((s) => (s.id === id ? fn(s) : s)) }
}

export function scoutReducer(state: RecruitmentState, action: ScoutAction): RecruitmentState {
  if (action.type === 'signalArrived') {
    if (state.signals.some((s) => s.id === action.signal.id)) return state
    return { ...state, signals: [{ ...action.signal, postedAt: action.signal.postedAt || action.at, foundAt: action.at }, ...state.signals] }
  }
  if (!can(action.by, 'signals.view')) return state
  if (action.type === 'handSignalsToSales') return bulkHand(state, action)
  const signal = state.signals.find((s) => s.id === action.signalId)
  if (!signal) return state
  switch (action.type) {
    case 'contactSignal':
      if (signal.status !== 'new') return state
      return patch(state, signal.id, (s) => ({ ...s, status: 'contacted', actedBy: action.byName, actedAt: action.at }))
    case 'handSignalToSales': {
      if (signal.status === 'handed' || !can(action.by, 'leads.add')) return state
      const lead: NewLead = {
        company: signal.company, sector: signal.sector, city: signal.city,
        contact: { name: signal.contact.name, title: signal.contact.title, email: signal.contact.email, phone: signal.contact.phone },
        value: signal.headcount * FEE_PER_HIRE, roles: signal.roles,
        source: action.by === 'sales' ? 'Market search' : action.by === 'hr' ? 'HR handoff' : 'Manager',
        ownerId: action.ownerId, nextStep: signal.status === 'contacted' ? 'Follow up on the first call' : 'First call', nextDue: action.at.slice(0, 10),
      }
      const handedOverBy = action.by === 'sales' ? undefined : action.byName
      const created = {
        id: action.leadId, company: lead.company, sector: lead.sector, city: lead.city, contact: lead.contact,
        stage: 'new' as const, value: lead.value, roles: lead.roles, nextStep: lead.nextStep, nextDue: lead.nextDue,
        ownerId: lead.ownerId, source: lead.source, handedOverBy, hot: signal.urgent, createdAt: action.at.slice(0, 10),
        activity: [{
          id: `${action.leadId}-a0`, at: action.at, kind: 'created' as const, by: action.byName,
          text: `Found by the job post scout on ${signal.source} (${signal.url}). ${signal.angle}${handedOverBy ? ` Handed over by ${handedOverBy}.` : ''}`,
        }],
      }
      const next = { ...state, leads: [created, ...state.leads] }
      return patch(next, signal.id, (s) => ({ ...s, status: 'handed', leadId: action.leadId, actedBy: action.byName, actedAt: action.at }))
    }
    case 'dismissSignal':
      if (!action.reason.trim()) return state
      return patch(state, signal.id, (s) => ({ ...s, status: 'dismissed', dismissReason: action.reason.trim(), actedBy: action.byName, actedAt: action.at }))
    case 'reopenSignal':
      if (signal.status !== 'dismissed') return state
      return patch(state, signal.id, (s) => ({ ...s, status: 'new', dismissReason: undefined, actedBy: undefined, actedAt: undefined }))
  }
}

export function filterSignals(signals: JobSignal[], view: SignalView, query = ''): JobSignal[] {
  const q = query.trim().toLowerCase()
  return signals
    .filter((s) => {
      switch (view) {
        case 'New': return s.status === 'new'
        case 'Urgent': return s.urgent && (s.status === 'new' || s.status === 'contacted')
        case 'Contacted': return s.status === 'contacted'
        case 'Handed to Sales': return s.status === 'handed'
        case 'Dismissed': return s.status === 'dismissed'
        case 'All': return true
      }
    })
    .filter((s) => !q || [s.company, s.sector, s.city, s.roles, s.contact.name, s.source].join(' ').toLowerCase().includes(q))
    .sort((a, b) => b.foundAt.localeCompare(a.foundAt))
}

export function scoutStats(state: RecruitmentState, today: string) {
  const s = state.signals
  const month = today.slice(0, 7)
  return {
    newCount: s.filter((x) => x.status === 'new').length,
    today: s.filter((x) => x.foundAt.startsWith(today)).length,
    urgent: s.filter((x) => x.urgent && x.status === 'new').length,
    contacted: s.filter((x) => x.status === 'contacted').length,
    handedMonth: s.filter((x) => x.status === 'handed' && x.actedAt?.startsWith(month)).length,
    handedAll: s.filter((x) => x.status === 'handed').length,
    handedValue: s.filter((x) => x.status === 'handed').reduce((n, x) => n + x.headcount * FEE_PER_HIRE, 0),
    headcountOpen: s.filter((x) => x.status === 'new' || x.status === 'contacted').reduce((n, x) => n + x.headcount, 0),
  }
}

export const expectedValue = (s: JobSignal) => randCompact(s.headcount * FEE_PER_HIRE)

/** "Found 12 min ago" style label. */
export function foundAgo(at: string, now: string): string {
  const mins = Math.max(0, Math.round((Date.parse(now) - Date.parse(at)) / 60_000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export interface Outreach {
  /** What to say when they pick up */
  call: string[]
  emailSubject: string
  emailBody: string
  /** Short reminders for the conversation */
  tips: string[]
}

/** The opener and the email. Drafted by GPT in production; this is the same shape, from a template. */
export function outreachFor(s: JobSignal, sender: { name: string; title: string; phone?: string }): Outreach {
  const first = firstNameOf(s.contact.name)
  const where = s.source === 'News' ? 'the news about your new work' : `your ${s.source === 'Company website' ? 'careers page' : s.source === 'Job board' ? 'job listing' : `${s.source} post`} for ${s.roles}`
  const pool = s.poolMatches > 0
    ? `We have ${s.poolMatches} ${s.poolMatches === 1 ? 'person' : 'people'} on our books who fit, available now.`
    : 'We can start a search for you this week.'
  return {
    call: [
      `Hi ${first}, it’s ${sender.name} from Talent One, a recruitment agency in KZN.`,
      `I saw ${where}. Is it still open?`,
      pool,
      `Could I send you ${s.poolMatches > 1 ? 'two or three' : 'a'} profile${s.poolMatches > 1 ? 's' : ''} today? You only pay if you hire.`,
      'If yes: confirm their email and the start date, then hand it to Sales.',
    ],
    emailSubject: `${s.roles.replace(/^\d+\s+/, (m) => m)} for ${s.company}`,
    emailBody: [
      `Hi ${first},`,
      '',
      `I saw ${where}. Talent One places ${s.sector.toLowerCase()} staff across KwaZulu-Natal and the Free State.`,
      '',
      `${pool} All of them have been interviewed, and have their references and qualifications checked.`,
      '',
      'Would it help if I sent you a few profiles this week? There’s no cost unless you hire, and every placement comes with a replacement guarantee.',
      '',
      'Kind regards,',
      sender.name,
      `${sender.title} · Talent One${sender.phone ? `\n${sender.phone}` : ''}`,
      '',
      'You’re getting this because your company advertised a vacancy publicly. Reply “remove” and we won’t contact you again.',
    ].join('\n'),
    tips: [
      s.urgent ? 'They’ve reposted: ask how long the role has been open.' : 'Ask when they need people to start.',
      s.contact.phone ? `Call first, then email. ${s.contact.name} was ${s.contact.foundOn.toLowerCase()}.` : 'No phone number found: email first.',
      'Don’t name candidates or share CVs: Recruitment sends profiles once the client agrees to our terms.',
    ],
  }
}

/** Notifications for HR and Sales: every new signal, newest first. */
export function signalNotifications(state: RecruitmentState) {
  return state.signals
    .filter((s) => s.status === 'new')
    .map((s) => ({
      id: `n-sig-${s.id}`,
      title: `${s.urgent ? 'Urgent: ' : ''}${s.company} is hiring`,
      detail: `${s.roles} · ${s.city} · via ${s.source}`,
      signalId: s.id,
    }))
}

export function scoutKpis(state: RecruitmentState, today: string): Kpi[] {
  const s = scoutStats(state, today)
  return [
    { id: 'new', label: 'Companies hiring', value: String(s.newCount), note: `${s.today} found today`, tone: 'blue', badge: s.urgent ? `${s.urgent} urgent` : undefined },
    { id: 'heads', label: 'People they need', value: String(s.headcountOpen), note: 'Across new and contacted posts', tone: 'lavender' },
    { id: 'contacted', label: 'Contacted', value: String(s.contacted), note: 'Waiting to hand to Sales', tone: 'teal' },
    { id: 'handed', label: 'Handed to Sales', value: String(s.handedMonth), note: `${s.handedAll} so far · ${randCompact(s.handedValue)} in fees`, tone: 'lime', badge: 'This month' },
  ]
}

// ── Bulk handoff: several companies to one rep, or shared across the team ──

/** A rep's work email. The demo directory only has the signed-in rep's, so the rest follow the company pattern. */
export function repEmail(rep: SalesRep): string {
  if (rep.name === SALES_ME.name) return SALES_ME.email
  return `${rep.name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@talentone.example`
}

export type BulkMode = { kind: 'one'; ownerId: string } | { kind: 'spread'; ownerIds: string[] }

/**
 * Who gets which company. "Spread" gives each company to the rep with the
 * fewest open leads so far (counting this batch), urgent posts first, so the
 * busiest rep isn't buried.
 */
export function planBulkHandoff(signals: JobSignal[], mode: BulkMode, leads: Lead[]): Record<string, string> {
  const plan: Record<string, string> = {}
  if (mode.kind === 'one') {
    for (const s of signals) plan[s.id] = mode.ownerId
    return plan
  }
  const reps = mode.ownerIds.filter((id) => SALES_TEAM.some((r) => r.id === id))
  if (!reps.length) return plan
  const load = new Map(reps.map((id) => [id, leads.filter((l) => l.ownerId === id && l.stage !== 'won' && l.stage !== 'lost').length]))
  const order = [...signals].sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.headcount - a.headcount)
  for (const s of order) {
    const pick = reps.reduce((best, id) => (load.get(id)! < load.get(best)! ? id : best), reps[0]!)
    plan[s.id] = pick
    load.set(pick, load.get(pick)! + 1)
  }
  return plan
}

/** The email each rep gets: every company's details, who to call and what to say. */
export function bulkHandoffEmail(rep: SalesRep, signals: JobSignal[], sender: { name: string; title: string }, note: string): { subject: string; body: string } {
  const n = signals.length
  const blocks = signals.map((s, i) => [
    `${i + 1}. ${s.company}${s.urgent ? ' (urgent)' : ''}`,
    `   Hiring: ${s.roles} · ${s.sector} · ${s.city}`,
    `   Worth about ${expectedValue(s)} in fees · ${s.poolMatches ? `${s.poolMatches} people in our pool fit` : 'nobody in our pool yet'}`,
    `   Contact: ${s.contact.name}, ${s.contact.title}`,
    `   Phone: ${s.contact.phone || 'none found, email first'} · Email: ${s.contact.email || 'none found'}`,
    `   Found on ${s.source}: ${s.url}`,
    `   Why now: ${s.angle}`,
    s.status === 'contacted' ? `   HR already made first contact${s.actedBy ? ` (${s.actedBy})` : ''}.` : '   Not contacted yet.',
  ].join('\n'))
  return {
    subject: `${n} new ${n === 1 ? 'lead' : 'leads'} from HR`,
    body: [
      `Hi ${firstNameOf(rep.name)},`,
      '',
      `I've handed you ${n} ${n === 1 ? 'company that is' : 'companies that are'} hiring. ${n === 1 ? 'It is' : 'They are'} in your leads now, with a first call as the next step.`,
      ...(note.trim() ? ['', note.trim()] : []),
      '',
      blocks.join('\n\n'),
      '',
      'Kind regards,',
      sender.name,
      `${sender.title} · Talent One`,
    ].join('\n'),
  }
}

function bulkHand(state: RecruitmentState, action: Extract<ScoutAction, { type: 'handSignalsToSales' }>): RecruitmentState {
  if (!can(action.by, 'leads.add')) return state
  let next = state
  const handed: { item: BulkItem; signal: JobSignal }[] = []
  for (const item of action.items) {
    const signal = next.signals.find((s) => s.id === item.signalId)
    if (!signal || signal.status === 'handed' || signal.status === 'dismissed' || !repOf(item.ownerId)) continue
    next = scoutReducer(next, { type: 'handSignalToSales', signalId: item.signalId, leadId: item.leadId, ownerId: item.ownerId, at: action.at, by: action.by, byName: action.byName })
    handed.push({ item, signal })
  }
  const byRep = new Map<string, typeof handed>()
  for (const h of handed) byRep.set(h.item.ownerId, [...(byRep.get(h.item.ownerId) ?? []), h])
  const sender = { name: action.byName, title: action.by === 'hr' ? 'HR' : action.by === 'management' ? 'Management' : 'Sales' }
  const mails: MailMessage[] = []
  for (const [ownerId, list] of byRep) {
    const rep = repOf(ownerId)!
    const id = action.mailIds[ownerId]
    if (!id) continue
    const mail = bulkHandoffEmail(rep, list.map((h) => h.signal), sender, action.note)
    mails.push({
      id, folder: 'sent', from: next.me.name, fromEmail: next.me.email, to: [{ name: rep.name, email: repEmail(rep) }], cc: [], attachments: [],
      subject: mail.subject, at: action.at, body: mail.body, unread: false, flagged: false, category: 'Internal',
      links: list.map((h) => ({ kind: 'lead' as const, id: h.item.leadId })),
    })
  }
  return { ...next, messages: [...mails, ...next.messages] }
}
