// Sales rules: leads, clients and campaigns. Pure functions only, like
// recruitment.ts, so the web and phone apps share them. The sales part of the
// app's state lives in the same store as mail, calendar and calls, so a call
// or an email to a lead's contact lands on that lead's timeline.

import { can } from './permissions'
import { LIMITS, cleanText, isEmail, phoneChars } from './limits'
import { rand } from './insights'
import { searchItems } from './text-match'
import { SALES_TEAM, SALES_TREND, type SalesRep } from './sales-data'
import type { RecruitmentState } from './recruitment'
import type {
  Activity, ActivityKind, Campaign, CampaignAudience, Client, ClientHealth, Contact, Kpi, Lead, LeadSource, LeadStage,
  LinkRef, PipelineTrend, Role, Task,
} from './types'

export const LEAD_STAGES: { id: LeadStage; label: string; probability: number; tone: 'neutral' | 'blue' | 'lavender' | 'amber' | 'teal' | 'green' }[] = [
  { id: 'new', label: 'New', probability: 0.1, tone: 'neutral' },
  { id: 'contacted', label: 'Contacted', probability: 0.2, tone: 'neutral' },
  { id: 'qualified', label: 'Qualified', probability: 0.4, tone: 'blue' },
  { id: 'proposal', label: 'Proposal', probability: 0.6, tone: 'lavender' },
  { id: 'negotiation', label: 'Negotiation', probability: 0.8, tone: 'amber' },
  { id: 'won', label: 'Won', probability: 1, tone: 'green' },
  { id: 'lost', label: 'Lost', probability: 0, tone: 'neutral' },
]

/** Stages a lead moves through before it's won or lost. */
export const OPEN_STAGES: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal', 'negotiation']

export const LEAD_SOURCES: LeadSource[] = ['HR handoff', 'Manager', 'Market search', 'Inbound', 'Referral', 'Import']

export const LEAD_VIEWS = ['All leads', 'My leads', 'Handed by me', 'Hot', 'Needs follow-up', 'Won', 'Lost'] as const
export type LeadView = (typeof LEAD_VIEWS)[number]

/** The lead tabs each department sees, first one opens by default. HR owns no leads: it follows the ones it handed over. */
export function leadViewsFor(role: Role): readonly LeadView[] {
  if (role === 'hr') return ['Handed by me', 'All leads', 'Won', 'Lost']
  return LEAD_VIEWS.filter((v) => v !== 'Handed by me')
}

export const HEALTH_TONE: Record<ClientHealth, 'green' | 'amber' | 'red'> = { Healthy: 'green', Watch: 'amber', 'At risk': 'red' }

/** Quarterly target for the signed-in sales executive, in rand. */
export const QUARTER_TARGET = 1_800_000
/** Monthly won-value goal. */
export const MONTH_GOAL = 1_500_000

export const stageInfo = (id: LeadStage) => LEAD_STAGES.find((s) => s.id === id)!
export const isOpen = (l: Lead) => l.stage !== 'won' && l.stage !== 'lost'
export const repOf = (id: string) => SALES_TEAM.find((r) => r.id === id)

/** "Zanele Khumalo" → "Zanele" */
export const firstNameOf = (name: string) => name.split(/\s+/)[0] ?? name

// ---------------------------------------------------------------------------
// Actions

export interface NewLead {
  company: string
  sector: string
  city: string
  contact: Contact
  value: number
  roles: string
  source: LeadSource
  ownerId: string
  nextStep: string
  nextDue: string
}

export type ActivityTarget = { kind: 'lead' | 'client'; id: string }

export type SalesAction =
  | { type: 'addLead'; lead: NewLead; id: string; at: string; by: Role; byName: string }
  | { type: 'importLeads'; leads: NewLead[]; ids: string[]; at: string; by: Role; byName: string }
  | { type: 'moveLead'; leadId: string; stage: LeadStage; at: string; byName: string; lostReason?: string; clientId?: string; taskId?: string }
  | { type: 'setNextStep'; leadId: string; nextStep: string; nextDue: string; nextTime?: string }
  | { type: 'toggleHot'; leadId: string }
  | { type: 'assignLead'; leadId: string; ownerId: string; at: string; byName: string }
  | { type: 'logActivity'; target: ActivityTarget; kind: ActivityKind; text: string; id: string; at: string; byName: string }
  | { type: 'requestRoles'; clientId: string; roles: string; at: string; byName: string; taskId: string }
  | { type: 'saveCampaign'; campaign: CampaignInput; id: string; ownerId: string }
  | { type: 'sendCampaign'; campaignId: string; at: string; by: Role; byName: string; schedule?: string }
  | { type: 'deleteCampaign'; campaignId: string }

export interface CampaignInput {
  name: string
  subject: string
  body: string
  audience: CampaignAudience
}

const SALES_TYPES = new Set<string>([
  'addLead', 'importLeads', 'moveLead', 'setNextStep', 'toggleHot', 'assignLead', 'logActivity',
  'requestRoles', 'saveCampaign', 'sendCampaign', 'deleteCampaign',
])

export const isSalesAction = (a: { type: string }): a is SalesAction => SALES_TYPES.has(a.type)

const handoverTitle = (l: Lead) => `Hand over ${l.company} to Recruitment`
const signedSla = (state: RecruitmentState, leadId: string) => state.proposals.find((p) => p.leadId === leadId && p.status === 'accepted')

/** Why a lead can't be marked won, or null when it can. A deal is only won once the client has signed the SLA. */
export function wonBlock(state: RecruitmentState, leadId: string): string | null {
  if (signedSla(state, leadId)) return null
  const p = state.proposals.find((x) => x.leadId === leadId)
  const next = !p || p.status === 'draft' || p.status === 'changes' ? 'Draft the SLA and send it for approval first.'
    : p.status === 'pending' ? 'The SLA is still waiting for approval.'
      : p.status === 'approved' ? 'The SLA is approved. Send it to the client and record their signature first.'
        : p.status === 'sent' ? 'The client hasn’t signed the SLA yet. Record their signature first.'
          : 'The client declined the SLA. Agree new terms first.'
  return `Can’t mark this as won yet. ${next}`
}

/** Why a won lead can't be reopened, or null when it can. */
export function reopenBlock(state: RecruitmentState, leadId: string): string | null {
  const lead = state.leads.find((l) => l.id === leadId)
  if (lead?.stage !== 'won') return null
  const client = state.clients.find((c) => c.leadId === leadId || c.company === lead.company)
  return client && (client.placementsYtd > 0 || client.revenueYtd > 0 || client.leadId !== leadId)
    ? `${lead.company} is already an active client, so this deal can’t be reopened.` : null
}

function newLead(l: NewLead, id: string, at: string, byName: string): Lead {
  return {
    id, company: l.company.trim(), sector: l.sector.trim(), city: l.city.trim(),
    contact: { name: l.contact.name.trim(), title: l.contact.title.trim(), email: l.contact.email.trim(), phone: l.contact.phone.trim() },
    stage: 'new', value: Math.max(0, Math.round(l.value) || 0), roles: l.roles.trim(),
    nextStep: l.nextStep.trim(), nextDue: l.nextDue, ownerId: l.ownerId, source: l.source, hot: false,
    createdAt: at.slice(0, 10),
    activity: [{ id: `${id}-a0`, at, kind: 'created', text: l.source === 'Import' ? 'Imported from a CSV file' : `Added by ${byName}`, by: byName }],
  }
}

const note = (id: string, at: string, kind: ActivityKind, text: string, by: string): Activity => ({ id, at, kind, text, by })

function patchLead(state: RecruitmentState, id: string, fn: (l: Lead) => Lead): RecruitmentState {
  return { ...state, leads: state.leads.map((l) => (l.id === id ? fn(l) : l)) }
}

function patchClient(state: RecruitmentState, id: string, fn: (c: Client) => Client): RecruitmentState {
  return { ...state, clients: state.clients.map((c) => (c.id === id ? fn(c) : c)) }
}

export function salesReducer(state: RecruitmentState, action: SalesAction): RecruitmentState {
  switch (action.type) {
    case 'addLead': {
      if (!can(action.by, 'leads.add') || !action.lead.company.trim()) return state
      return { ...state, leads: [newLead(safeLead(action.lead), action.id, action.at, action.byName), ...state.leads] }
    }
    case 'importLeads': {
      if (!can(action.by, 'leads.add')) return state
      const known = new Set(state.leads.map((l) => l.company.toLowerCase()))
      const fresh = action.leads.slice(0, MAX_IMPORT_ROWS)
        .map((l, i) => ({ l: safeLead(l), id: action.ids[i]! }))
        .filter(({ l }) => l.company.trim() && !known.has(l.company.trim().toLowerCase()))
        .map(({ l, id }) => newLead(l, id, action.at, action.byName))
      return { ...state, leads: [...fresh, ...state.leads] }
    }
    case 'moveLead': {
      const lead = state.leads.find((l) => l.id === action.leadId)
      if (!lead || lead.stage === action.stage) return state
      if (action.stage === 'lost' && !action.lostReason?.trim()) return state
      if (action.stage === 'won' ? wonBlock(state, lead.id) : reopenBlock(state, lead.id)) return state
      const label = stageInfo(action.stage).label
      const reopening = !isOpen(lead) && (OPEN_STAGES as string[]).includes(action.stage)
      const text = action.stage === 'lost' ? `Lost: ${action.lostReason!.trim()}` : `${reopening ? 'Reopened. ' : ''}Moved to ${label}`
      let next = patchLead(state, lead.id, (l) => ({
        ...l, stage: action.stage,
        closedAt: action.stage === 'won' || action.stage === 'lost' ? action.at.slice(0, 10) : undefined,
        lostReason: action.stage === 'lost' ? action.lostReason!.trim() : undefined,
        hot: action.stage === 'won' || action.stage === 'lost' ? false : l.hot,
        nextStep: action.stage === 'won' ? 'Hand over to Recruitment' : action.stage === 'lost' || l.stage === 'won' ? '' : l.nextStep,
        nextDue: action.stage === 'won' || action.stage === 'lost' ? '' : l.nextDue,
        activity: [note(`${l.id}-s${l.activity.length}`, action.at, 'stage', text, action.byName), ...l.activity],
      }))
      // Undoing a win takes back the client record and the hand-over task it made.
      if (lead.stage === 'won') {
        next = {
          ...next,
          clients: next.clients.filter((c) => c.leadId !== lead.id),
          tasks: next.tasks.filter((t) => t.done || t.title !== handoverTitle(lead)),
        }
      }
      // A won lead becomes a client, and Recruitment gets a hand-over task.
      if (action.stage === 'won' && !state.clients.some((c) => c.leadId === lead.id || c.company === lead.company)) {
        const signed = signedSla(state, lead.id)?.terms
        const client: Client = {
          id: action.clientId ?? `cl-${lead.id}`, company: lead.company, sector: lead.sector, city: lead.city,
          contacts: [lead.contact], since: action.at.slice(0, 10), ownerId: lead.ownerId,
          terms: signed ? `${signed.feePct}% of annual salary · ${signed.guaranteeDays}-day guarantee` : 'Terms not captured', renewal: addYear(action.at.slice(0, 10)),
          placementsYtd: 0, revenueYtd: 0, health: 'Healthy', requestedRoles: lead.roles ? [lead.roles] : [], leadId: lead.id,
          activity: [note(`${lead.id}-won`, action.at, 'note', `Won from lead. Agreed value ${rand(lead.value)}.`, action.byName)],
        }
        next = { ...next, clients: [client, ...next.clients] }
      }
      if (action.stage === 'won' && action.taskId) {
        const task: Task = { id: action.taskId, title: handoverTitle(lead), due: action.at.slice(0, 10), priority: 'High', done: false, links: [{ kind: 'lead', id: lead.id }] }
        next = { ...next, tasks: [task, ...next.tasks] }
      }
      return next
    }
    case 'setNextStep':
      return patchLead(state, action.leadId, (l) => ({ ...l, nextStep: action.nextStep.trim(), nextDue: action.nextStep.trim() ? action.nextDue : '', nextTime: action.nextTime || undefined }))
    case 'toggleHot':
      return patchLead(state, action.leadId, (l) => ({ ...l, hot: !l.hot }))
    case 'assignLead': {
      const rep = repOf(action.ownerId)
      if (!rep) return state
      return patchLead(state, action.leadId, (l) => l.ownerId === rep.id ? l : ({
        ...l, ownerId: rep.id,
        activity: [note(`${l.id}-o${l.activity.length}`, action.at, 'note', `Assigned to ${rep.name}`, action.byName), ...l.activity],
      }))
    }
    case 'logActivity': {
      const text = action.text.trim()
      if (!text) return state
      const item = note(action.id, action.at, action.kind, text, action.byName)
      return action.target.kind === 'lead'
        ? patchLead(state, action.target.id, (l) => ({ ...l, activity: [item, ...l.activity] }))
        : patchClient(state, action.target.id, (c) => ({ ...c, activity: [item, ...c.activity] }))
    }
    case 'requestRoles': {
      const roles = action.roles.trim()
      const client = state.clients.find((c) => c.id === action.clientId)
      if (!roles || !client) return state
      const next = patchClient(state, client.id, (c) => ({
        ...c, requestedRoles: [...c.requestedRoles, roles],
        activity: [note(`${c.id}-r${c.activity.length}`, action.at, 'note', `Asked Recruitment to open: ${roles}`, action.byName), ...c.activity],
      }))
      const task: Task = { id: action.taskId, title: `Brief Recruitment: ${roles} for ${client.company}`, due: action.at.slice(0, 10), priority: 'Normal', done: false, links: [{ kind: 'client', id: client.id }] }
      return { ...next, tasks: [task, ...next.tasks] }
    }
    case 'saveCampaign': {
      const existing = state.campaigns.find((c) => c.id === action.id)
      if (existing && existing.status !== 'Draft') return state
      const c: Campaign = {
        id: action.id, ...action.campaign, name: action.campaign.name.trim() || 'Untitled campaign',
        status: 'Draft', recipients: 0, opened: 0, replied: 0, ownerId: existing?.ownerId ?? action.ownerId,
      }
      return { ...state, campaigns: existing ? state.campaigns.map((x) => (x.id === c.id ? c : x)) : [c, ...state.campaigns] }
    }
    case 'sendCampaign': {
      if (!can(action.by, 'campaigns.send')) return state
      const c = state.campaigns.find((x) => x.id === action.campaignId)
      if (!c || c.status === 'Sent' || campaignProblem(c)) return state
      const people = audienceOf(state, c.audience)
      if (people.length === 0) return state
      if (action.schedule) {
        return { ...state, campaigns: state.campaigns.map((x) => (x.id === c.id ? { ...x, status: 'Scheduled', sendAt: action.schedule, recipients: people.length } : x)) }
      }
      let next: RecruitmentState = { ...state, campaigns: state.campaigns.map((x) => (x.id === c.id ? { ...x, status: 'Sent', sendAt: action.at, recipients: people.length } : x)) }
      for (const p of people) {
        const item = note(`${c.id}-${p.link.id}`, action.at, 'email', `Campaign sent: ${c.subject}`, action.byName)
        next = p.link.kind === 'lead'
          ? patchLead(next, p.link.id, (l) => ({ ...l, activity: [item, ...l.activity] }))
          : patchClient(next, p.link.id, (cl) => ({ ...cl, activity: [item, ...cl.activity] }))
      }
      return next
    }
    case 'deleteCampaign':
      return { ...state, campaigns: state.campaigns.filter((c) => c.id !== action.campaignId || c.status === 'Sent') }
  }
}

/** Adds a timeline entry to whichever leads and clients a call or email is linked to. */
export function logToLinks(state: RecruitmentState, links: LinkRef[], kind: ActivityKind, text: string, id: string, at: string, byName: string): RecruitmentState {
  let next = state
  for (const l of links) {
    if (l.kind === 'lead' || l.kind === 'client') {
      next = salesReducer(next, { type: 'logActivity', target: { kind: l.kind, id: l.id }, kind, text, id: `${id}-${l.id}`, at, byName })
    }
  }
  return next
}

// ---------------------------------------------------------------------------
// Read helpers

/** 4250000 → "R 4.25m", 845000 → "R 845k". A non-breaking space keeps the R with the number. */
export function randCompact(n: number): string {
  if (n >= 1_000_000) return `R\u00A0${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2).replace(/\.?0+$/, '')}m`
  if (n >= 1000) return `R\u00A0${Math.round(n / 1000)}k`
  return `R\u00A0${Math.round(n)}`
}

function addYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const next = new Date(Date.UTC(y! + 1, m! - 1, d!))
  next.setUTCDate(next.getUTCDate() - 1)
  return next.toISOString().slice(0, 10)
}

export function weighted(l: Lead): number {
  return l.value * stageInfo(l.stage).probability
}

/** A next step is due when its date is today or earlier. */
export const followUpDue = (l: Lead, today: string) => isOpen(l) && !!l.nextDue && l.nextDue <= today
export const overdue = (l: Lead, today: string) => isOpen(l) && !!l.nextDue && l.nextDue < today

export function filterLeads(leads: Lead[], opts: { view: LeadView; query: string; me: string; today: string; stage?: LeadStage | 'all'; meName?: string }): Lead[] {
  const shown = leads
    .filter((l) => {
      switch (opts.view) {
        case 'All leads': return isOpen(l)
        case 'My leads': return isOpen(l) && l.ownerId === opts.me
        case 'Handed by me': return !!opts.meName && l.handedOverBy === opts.meName
        case 'Hot': return isOpen(l) && l.hot
        case 'Needs follow-up': return followUpDue(l, opts.today) || (isOpen(l) && !l.nextStep)
        case 'Won': return l.stage === 'won'
        case 'Lost': return l.stage === 'lost'
      }
    })
    .filter((l) => !opts.stage || opts.stage === 'all' || l.stage === opts.stage)
  return searchItems(shown, opts.query, (l) => [l.company, l.sector, l.city, l.contact.name, l.contact.email, l.roles, l.source, l.handedOverBy])
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || b.value - a.value)
}

// Leads with a dated next step first (soonest first), then undated, then closed.
function sortKey(l: Lead): string {
  if (!isOpen(l)) return `3${String(99999999 - Number((l.closedAt ?? '0').replaceAll('-', ''))).padStart(8, '0')}`
  return l.nextDue ? `1${l.nextDue}${l.nextTime ?? ''}` : '2'
}

export function pipelineSummary(state: RecruitmentState, me: string, today: string) {
  const mine = state.leads.filter((l) => l.ownerId === me)
  const open = mine.filter(isOpen)
  const month = today.slice(0, 7)
  const wonMonth = mine.filter((l) => l.stage === 'won' && l.closedAt?.startsWith(month))
  const closed = mine.filter((l) => l.closedAt && l.stage === 'won')
  const days = closed.map((l) => daysBetween(l.createdAt, l.closedAt!))
  return {
    openCount: open.length,
    openValue: open.reduce((n, l) => n + l.value, 0),
    weighted: open.reduce((n, l) => n + weighted(l), 0),
    wonCount: wonMonth.length,
    wonValue: wonMonth.reduce((n, l) => n + l.value, 0),
    due: open.filter((l) => followUpDue(l, today)).length,
    overdue: open.filter((l) => overdue(l, today)).length,
    avgDays: days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : 0,
    newFromHandoffs: open.filter((l) => l.stage === 'new' && (l.source === 'HR handoff' || l.source === 'Manager')).length,
  }
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

export function salesKpis(state: RecruitmentState, me: string, today: string): Kpi[] {
  const s = pipelineSummary(state, me, today)
  return [
    { id: 'pipeline', label: 'Open pipeline', value: randCompact(s.openValue), note: `${s.openCount} open leads`, tone: 'blue', badge: `${s.newFromHandoffs} new handoffs`, trend: SALES_TREND.series[0]!.values.slice(-6) },
    { id: 'forecast', label: 'Weighted forecast', value: randCompact(s.weighted), note: `Q1 target ${randCompact(QUARTER_TARGET)}`, tone: 'lavender', progress: Math.min(100, Math.round((s.weighted / QUARTER_TARGET) * 100)) },
    { id: 'won', label: 'Won this month', value: randCompact(s.wonValue), note: `${s.wonCount} ${s.wonCount === 1 ? 'client' : 'clients'} signed`, tone: 'teal', badge: `Goal ${randCompact(MONTH_GOAL)}`, progress: Math.min(100, Math.round((s.wonValue / MONTH_GOAL) * 100)) },
    { id: 'follow', label: 'Follow-ups due', value: String(s.due), note: s.overdue ? `${s.overdue} overdue` : 'All on time', tone: 'lime', badge: 'Today' },
  ]
}

/** Weekly sales activity for the dashboard's line chart. */
export function getSalesTrend(): PipelineTrend {
  return SALES_TREND
}

export function leadsByStage(leads: Lead[]): { stage: (typeof LEAD_STAGES)[number]; leads: Lead[]; value: number }[] {
  return LEAD_STAGES.filter((s) => s.id !== 'lost').map((stage) => {
    const list = leads.filter((l) => l.stage === stage.id)
    return { stage, leads: list, value: list.reduce((n, l) => n + l.value, 0) }
  })
}

/** Open jobs Recruitment is working on for this client. */
export function clientJobs(state: RecruitmentState, c: Client) {
  return state.jobs.filter((j) => j.client === c.company)
}

export function audienceOf(state: RecruitmentState, a: CampaignAudience): { name: string; email: string; company: string; link: LinkRef }[] {
  const seen = new Set<string>()
  const out: { name: string; email: string; company: string; link: LinkRef }[] = []
  for (const l of state.leads) {
    if (!a.stages.includes(l.stage)) continue
    if (a.sector && !l.sector.toLowerCase().includes(a.sector.toLowerCase())) continue
    if (!l.contact.email || seen.has(l.contact.email)) continue
    seen.add(l.contact.email)
    out.push({ name: l.contact.name, email: l.contact.email, company: l.company, link: { kind: 'lead', id: l.id } })
  }
  if (a.clients) {
    for (const c of state.clients) {
      if (a.sector && !c.sector.toLowerCase().includes(a.sector.toLowerCase())) continue
      const p = c.contacts[0]
      if (!p?.email || seen.has(p.email)) continue
      seen.add(p.email)
      out.push({ name: p.name, email: p.email, company: c.company, link: { kind: 'client', id: c.id } })
    }
  }
  return out
}

export function campaignProblem(c: Pick<Campaign, 'subject' | 'body'>): string | null {
  if (!c.subject.trim()) return 'Add a subject.'
  if (!c.body.trim()) return 'Write the message.'
  return null
}

/** The message as one recipient will see it. */
export function personalise(text: string, p: { name: string; company: string }): string {
  return text.replaceAll('{{first_name}}', firstNameOf(p.name)).replaceAll('{{company}}', p.company)
}

export const rate = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)

export function emptyCampaign(signature: string): CampaignInput {
  return {
    name: '', subject: '',
    body: `Hi {{first_name}},\n\n\n\n${signature}`,
    audience: { stages: ['contacted', 'qualified'], sector: '', clients: false },
  }
}

/** Leads and clients for whatever a link points at, for chips and labels. */
export function salesLinkLabel(state: RecruitmentState, link: LinkRef): string | null {
  if (link.kind === 'lead') return state.leads.find((l) => l.id === link.id)?.company ?? 'Lead'
  if (link.kind === 'client') return state.clients.find((c) => c.id === link.id)?.company ?? 'Client'
  return null
}

/** Links for an email address that belongs to a lead's or client's contact. */
export function linksForEmail(state: RecruitmentState, email: string | undefined): LinkRef[] {
  if (!email) return []
  const e = email.toLowerCase()
  const lead = state.leads.find((l) => l.contact.email.toLowerCase() === e)
  if (lead) return [{ kind: 'lead', id: lead.id }]
  const client = state.clients.find((c) => c.contacts.some((p) => p.email.toLowerCase() === e))
  return client ? [{ kind: 'client', id: client.id }] : []
}

// ---------------------------------------------------------------------------
// CSV import and export

const CSV_COLUMNS = ['Company', 'Sector', 'City', 'Contact', 'Title', 'Email', 'Phone', 'Value', 'Roles', 'Stage', 'Next step', 'Due', 'Owner', 'Source'] as const

function csvCell(v: string | number): string {
  // A cell starting with = + - @ runs as a formula in Excel: neutralise it.
  const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

/** The most rows one CSV import may add. */
export const MAX_IMPORT_ROWS = 1000

/** Trims every field of a new lead to its limit, drops control characters, and keeps only a valid email and phone. */
export function safeLead(l: NewLead): NewLead {
  const c = (v: string, n: number) => cleanText(v, n).trim()
  const email = c(l.contact.email, LIMITS.email)
  return {
    ...l,
    company: c(l.company, LIMITS.company), sector: c(l.sector, LIMITS.short), city: c(l.city, LIMITS.short), roles: c(l.roles, LIMITS.short),
    contact: { name: c(l.contact.name, LIMITS.name), title: c(l.contact.title, LIMITS.title), email: email && isEmail(email) ? email : '', phone: phoneChars(l.contact.phone).trim() },
    value: Math.max(0, Math.min(Number.isFinite(l.value) ? l.value : 0, 999_999_999)),
    nextStep: c(l.nextStep, LIMITS.short),
  }
}

export function leadsToCsv(leads: Lead[]): string {
  const rows = leads.map((l) => [
    l.company, l.sector, l.city, l.contact.name, l.contact.title, l.contact.email, l.contact.phone, l.value, l.roles,
    stageInfo(l.stage).label, l.nextStep, l.nextDue, repOf(l.ownerId)?.name ?? '', l.source,
  ].map(csvCell).join(','))
  return [CSV_COLUMNS.join(','), ...rows].join('\n')
}

/** Splits CSV text into rows of cells, honouring quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim()))
}

/** Reads leads from a CSV with a header row. Needs at least a Company column. */
export function leadsFromCsv(text: string, ownerId: string): { leads: NewLead[]; skipped: number; error?: string } {
  const rows = parseCsv(text)
  if (rows.length < 2) return { leads: [], skipped: 0, error: 'The file has no rows under the header.' }
  const header = rows[0]!.map((h) => h.trim().toLowerCase())
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h))
  const ci = {
    company: col('company', 'company name', 'organisation', 'organization'), sector: col('sector', 'industry'), city: col('city', 'town', 'location'),
    contact: col('contact', 'contact name', 'name'), title: col('title', 'job title'), email: col('email', 'e-mail'), phone: col('phone', 'mobile', 'telephone'),
    value: col('value', 'deal value'), roles: col('roles', 'need', 'roles needed'),
  }
  if (ci.company < 0) return { leads: [], skipped: 0, error: 'Add a "Company" column to the file.' }
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '')
  let skipped = 0
  const leads: NewLead[] = []
  if (rows.length - 1 > MAX_IMPORT_ROWS) return { leads: [], skipped: 0, error: `That file has ${rows.length - 1} rows. Import ${MAX_IMPORT_ROWS} at most at a time.` }
  for (const r of rows.slice(1)) {
    const company = get(r, ci.company)
    if (!company) { skipped++; continue }
    leads.push(safeLead({
      company, sector: get(r, ci.sector), city: get(r, ci.city),
      contact: { name: get(r, ci.contact), title: get(r, ci.title), email: get(r, ci.email), phone: get(r, ci.phone) },
      value: Number(get(r, ci.value).replace(/[^\d.]/g, '')) || 0, roles: get(r, ci.roles),
      source: 'Import', ownerId, nextStep: 'First call', nextDue: '',
    }))
  }
  return { leads, skipped }
}

// ---------------------------------------------------------------------------
// Sales leaderboard

export const SALES_PERIODS = ['December', 'This quarter', '2026'] as const
export type SalesPeriod = (typeof SALES_PERIODS)[number]

export interface SalesStats { won: number; wonValue: number; calls: number; meetings: number; goal: number }

const SALES_STATS: Record<string, Record<SalesPeriod, SalesStats>> = {
  'u-kabelo': { December: { won: 1, wonValue: 980000, calls: 41, meetings: 9, goal: 1500000 }, 'This quarter': { won: 4, wonValue: 1890000, calls: 133, meetings: 31, goal: 4000000 }, 2026: { won: 13, wonValue: 6120000, calls: 512, meetings: 118, goal: 14000000 } },
  'u-lesedi': { December: { won: 1, wonValue: 640000, calls: 38, meetings: 8, goal: 1200000 }, 'This quarter': { won: 3, wonValue: 1570000, calls: 120, meetings: 25, goal: 3400000 }, 2026: { won: 11, wonValue: 5480000, calls: 470, meetings: 102, goal: 12000000 } },
  'u-zinhle': { December: { won: 0, wonValue: 0, calls: 29, meetings: 6, goal: 1200000 }, 'This quarter': { won: 2, wonValue: 1240000, calls: 104, meetings: 22, goal: 3400000 }, 2026: { won: 9, wonValue: 4310000, calls: 401, meetings: 90, goal: 12000000 } },
  'u-ryan': { December: { won: 1, wonValue: 410000, calls: 33, meetings: 5, goal: 1000000 }, 'This quarter': { won: 2, wonValue: 760000, calls: 97, meetings: 17, goal: 3000000 }, 2026: { won: 7, wonValue: 3020000, calls: 366, meetings: 71, goal: 10000000 } },
}

/** One person on the Sales leaderboard. Managers can add, change and remove these. */
export interface BoardEntry { rep: SalesRep; stats: Record<SalesPeriod, SalesStats> }

export const SALES_BOARD: BoardEntry[] = SALES_TEAM.map((rep) => ({ rep, stats: SALES_STATS[rep.id]! }))

export function salesLeaderboard(period: SalesPeriod, board: BoardEntry[] = SALES_BOARD) {
  return board
    .map(({ rep, stats }) => ({ rep, ...stats[period] }))
    .sort((a, b) => b.wonValue - a.wonValue || b.won - a.won)
    .map((r, i) => ({ ...r, rank: i + 1, goalPct: r.goal > 0 ? Math.min(100, Math.round((r.wonValue / r.goal) * 100)) : 0 }))
}
