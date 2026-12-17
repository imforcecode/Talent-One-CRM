// SLA proposals: Sales drafts the terms for a lead, HR or a manager approves
// them, and only then can Sales send them to the client. Terms outside the
// fee policy need a manager. Nobody approves their own proposal.

import { can } from './permissions'
import type { RecruitmentState } from './recruitment'
import { firstNameOf, randCompact } from './sales'
import type { Lead, MailMessage, Role } from './types'

export type SlaStatus = 'draft' | 'pending' | 'changes' | 'approved' | 'sent' | 'accepted' | 'declined'

export interface SlaTerms {
  /** Placement fee, % of the hire's first-year salary. */
  feePct: number
  roles: string
  headcount: number
  /** Free replacement if a placement leaves within this many days. */
  guaranteeDays: number
  /** Invoice due this many days after the hire starts. */
  paymentDays: number
  /** Days Talent One has to present a shortlist. */
  shortlistDays: number
  /** Exclusive search for this many days (0 = not exclusive). */
  exclusiveDays: number
  /** Average first-year salary per hire, in rand, for the estimate. */
  avgSalary: number
  notes: string
}

export interface SlaEvent { at: string; by: string; text: string }

export interface SlaProposal {
  id: string
  leadId: string
  company: string
  version: number
  status: SlaStatus
  terms: SlaTerms
  createdBy: string
  createdAt: string
  submittedAt?: string
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
  sentAt?: string
  history: SlaEvent[]
}

export const SLA_STATUS_LABEL: Record<SlaStatus, string> = {
  draft: 'Draft', pending: 'Waiting for approval', changes: 'Changes requested', approved: 'Approved',
  sent: 'Sent to client', accepted: 'Signed', declined: 'Declined',
}
export const SLA_STATUS_TONE: Record<SlaStatus, 'neutral' | 'amber' | 'red' | 'green' | 'blue' | 'lavender'> = {
  draft: 'neutral', pending: 'amber', changes: 'red', approved: 'green', sent: 'blue', accepted: 'green', declined: 'neutral',
}

/** The fee policy. Inside it, HR or a manager can approve. Outside it, only a manager. */
export const SLA_POLICY = { minFeePct: 15, maxGuaranteeDays: 90, minPaymentDays: 7, maxPaymentDays: 30, maxExclusiveDays: 60 }

export function defaultTerms(lead: Lead): SlaTerms {
  const headcount = Number(/\d+/.exec(lead.roles)?.[0] ?? 1) || 1
  return { feePct: 18, roles: lead.roles, headcount, guaranteeDays: 60, paymentDays: 30, shortlistDays: 10, exclusiveDays: 0, avgSalary: 240_000, notes: '' }
}

/** Why a proposal needs a manager, if it does. */
export function policyFlags(t: SlaTerms): string[] {
  const f: string[] = []
  if (t.feePct < SLA_POLICY.minFeePct) f.push(`Fee below ${SLA_POLICY.minFeePct}%`)
  if (t.guaranteeDays > SLA_POLICY.maxGuaranteeDays) f.push(`Guarantee over ${SLA_POLICY.maxGuaranteeDays} days`)
  if (t.paymentDays > SLA_POLICY.maxPaymentDays) f.push(`Payment terms over ${SLA_POLICY.maxPaymentDays} days`)
  if (t.exclusiveDays > SLA_POLICY.maxExclusiveDays) f.push(`Exclusivity over ${SLA_POLICY.maxExclusiveDays} days`)
  return f
}

/** Problems that stop a proposal being submitted at all. */
export function termErrors(t: SlaTerms): string[] {
  const e: string[] = []
  if (!(t.feePct > 0 && t.feePct <= 35)) e.push('Fee must be between 1% and 35%')
  if (!t.roles.trim()) e.push('Say which roles it covers')
  if (!(t.headcount >= 1)) e.push('Headcount must be at least 1')
  if (!(t.paymentDays >= SLA_POLICY.minPaymentDays)) e.push(`Payment terms must be at least ${SLA_POLICY.minPaymentDays} days`)
  if (!(t.guaranteeDays >= 0) || !(t.shortlistDays >= 1) || !(t.exclusiveDays >= 0) || !(t.avgSalary > 0)) e.push('Check the numbers')
  return e
}

export const estimatedFees = (t: SlaTerms) => Math.round((t.headcount * t.avgSalary * t.feePct) / 100)

/** Can this person approve this proposal? Returns the reason when they can't. */
export function approvalBlock(p: SlaProposal, role: Role, name: string): string | null {
  if (!can(role, 'sla.approve')) return 'Only HR or a manager can approve SLA proposals.'
  if (p.status !== 'pending') return 'This proposal isn’t waiting for approval.'
  if (p.createdBy === name) return 'You can’t approve your own proposal.'
  if (policyFlags(p.terms).length && role !== 'management') return 'Outside the fee policy: a manager has to approve this one.'
  return null
}

export type SlaAction =
  | { type: 'saveProposal'; id: string; leadId: string; terms: SlaTerms; at: string; by: Role; byName: string }
  | { type: 'submitProposal'; id: string; at: string; by: Role; byName: string }
  | { type: 'reviewProposal'; id: string; decision: 'approve' | 'changes'; note: string; at: string; by: Role; byName: string }
  | { type: 'sendProposal'; id: string; mailId: string; at: string; by: Role; byName: string }
  | { type: 'closeProposal'; id: string; outcome: 'accepted' | 'declined'; at: string; by: Role; byName: string }

const TYPES = new Set<string>(['saveProposal', 'submitProposal', 'reviewProposal', 'sendProposal', 'closeProposal'])
export const isSlaAction = (a: { type: string }): a is SlaAction => TYPES.has(a.type)

function logLead(state: RecruitmentState, leadId: string, at: string, by: string, text: string, kind: 'note' | 'email' | 'stage' = 'note'): RecruitmentState {
  return {
    ...state,
    leads: state.leads.map((l) => (l.id === leadId ? { ...l, activity: [{ id: `${leadId}-sla-${at}-${l.activity.length}`, at, kind, by, text }, ...l.activity] } : l)),
  }
}

function patch(state: RecruitmentState, id: string, fn: (p: SlaProposal) => SlaProposal): RecruitmentState {
  return { ...state, proposals: state.proposals.map((p) => (p.id === id ? fn(p) : p)) }
}

export function slaReducer(state: RecruitmentState, action: SlaAction): RecruitmentState {
  const at = action.at
  if (action.type === 'saveProposal') {
    if (!can(action.by, 'sla.create') || termErrors(action.terms).length) return state
    const lead = state.leads.find((l) => l.id === action.leadId)
    if (!lead) return state
    const existing = state.proposals.find((p) => p.id === action.id)
    if (existing) {
      if (existing.status === 'pending' || existing.status === 'accepted') return state
      // Changing approved or sent terms starts a new version that needs approval again.
      const reopened = existing.status === 'approved' || existing.status === 'sent' || existing.status === 'declined'
      return patch(state, existing.id, (p) => ({
        ...p, terms: action.terms, status: 'draft', version: reopened ? p.version + 1 : p.version,
        reviewedBy: reopened ? undefined : p.reviewedBy, reviewedAt: reopened ? undefined : p.reviewedAt,
        history: [{ at, by: action.byName, text: reopened ? `Edited: version ${p.version + 1} needs approval again` : 'Edited the terms' }, ...p.history],
      }))
    }
    const created: SlaProposal = {
      id: action.id, leadId: lead.id, company: lead.company, version: 1, status: 'draft', terms: action.terms,
      createdBy: action.byName, createdAt: at, history: [{ at, by: action.byName, text: 'Drafted' }],
    }
    return { ...state, proposals: [created, ...state.proposals] }
  }
  const p = state.proposals.find((x) => x.id === action.id)
  if (!p) return state
  switch (action.type) {
    case 'submitProposal': {
      if (!can(action.by, 'sla.create') || (p.status !== 'draft' && p.status !== 'changes') || termErrors(p.terms).length) return state
      const flags = policyFlags(p.terms)
      const next = patch(state, p.id, (x) => ({
        ...x, status: 'pending', submittedAt: at, reviewNote: undefined,
        history: [{ at, by: action.byName, text: flags.length ? `Sent for approval. Needs a manager: ${flags.join(', ').toLowerCase()}` : 'Sent for approval' }, ...x.history],
      }))
      return logLead(next, p.leadId, at, action.byName, `SLA proposal v${p.version} sent for approval`)
    }
    case 'reviewProposal': {
      if (approvalBlock(p, action.by, action.byName)) return state
      if (action.decision === 'changes' && !action.note.trim()) return state
      const approved = action.decision === 'approve'
      const next = patch(state, p.id, (x) => ({
        ...x, status: approved ? 'approved' : 'changes', reviewedBy: action.byName, reviewedAt: at, reviewNote: action.note.trim() || undefined,
        history: [{ at, by: action.byName, text: approved ? `Approved${action.note.trim() ? `: ${action.note.trim()}` : ''}` : `Asked for changes: ${action.note.trim()}` }, ...x.history],
      }))
      return logLead(next, p.leadId, at, action.byName, approved ? `SLA proposal v${p.version} approved` : `Changes requested on the SLA proposal: ${action.note.trim()}`)
    }
    case 'sendProposal': {
      if (!can(action.by, 'sla.create') || p.status !== 'approved') return state
      const lead = state.leads.find((l) => l.id === p.leadId)
      if (!lead || !lead.contact.email) return state
      const doc = slaEmail(p, lead, { name: action.byName })
      const mail: MailMessage = {
        id: action.mailId, folder: 'sent', from: state.me.name, fromEmail: state.me.email,
        to: [{ name: lead.contact.name, email: lead.contact.email }], cc: [], attachments: [{ name: `Talent One SLA - ${p.company} v${p.version}.pdf`, size: 86_000 }],
        subject: doc.subject, at, body: doc.body, unread: false, flagged: false, category: 'Client', links: [{ kind: 'lead', id: lead.id }],
      }
      let next = patch(state, p.id, (x) => ({ ...x, status: 'sent', sentAt: at, history: [{ at, by: action.byName, text: `Sent to ${lead.contact.name}` }, ...x.history] }))
      next = { ...next, messages: [mail, ...next.messages] }
      if (['new', 'contacted', 'qualified'].includes(lead.stage)) next = { ...next, leads: next.leads.map((l) => (l.id === lead.id ? { ...l, stage: 'proposal' } : l)) }
      return logLead(next, lead.id, at, action.byName, `SLA proposal v${p.version} emailed to ${lead.contact.name}`, 'email')
    }
    case 'closeProposal': {
      if (!can(action.by, 'sla.create') || p.status !== 'sent') return state
      const signed = action.outcome === 'accepted'
      const next = patch(state, p.id, (x) => ({ ...x, status: action.outcome, history: [{ at, by: action.byName, text: signed ? 'Client signed' : 'Client declined' }, ...x.history] }))
      return logLead(next, p.leadId, at, action.byName, signed ? `Client signed SLA v${p.version}` : `Client declined SLA v${p.version}`)
    }
  }
}

/** The email (and attached document) the client gets. */
export function slaEmail(p: SlaProposal, lead: Lead, sender: { name: string }): { subject: string; body: string } {
  const t = p.terms
  return {
    subject: `Service level agreement: ${p.company}`,
    body: [
      `Hi ${firstNameOf(lead.contact.name)},`,
      '',
      `As discussed, here is our proposed service level agreement for ${t.roles}. The full document is attached.`,
      '',
      `• Placement fee: ${t.feePct}% of each hire's first-year salary`,
      `• Shortlist: within ${t.shortlistDays} working days of the brief`,
      `• Replacement guarantee: ${t.guaranteeDays} days, free of charge`,
      `• Payment: ${t.paymentDays} days from each hire's start date`,
      t.exclusiveDays ? `• Exclusive search for ${t.exclusiveDays} days` : '• Not exclusive',
      `• Estimated total for ${t.headcount} ${t.headcount === 1 ? 'hire' : 'hires'}: ${randCompact(estimatedFees(t))}, payable only when someone starts`,
      ...(t.notes.trim() ? ['', t.notes.trim()] : []),
      '',
      'Reply to this email or sign the attached copy to go ahead. I’m happy to talk it through.',
      '',
      'Kind regards,',
      sender.name,
      'Talent One',
    ].join('\n'),
  }
}

export const proposalFor = (state: RecruitmentState, leadId: string) =>
  state.proposals.filter((p) => p.leadId === leadId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]

export const SLA_VIEWS = ['Waiting for approval', 'Changes requested', 'Approved', 'Sent', 'All'] as const
export type SlaView = (typeof SLA_VIEWS)[number]

export function filterProposals(list: SlaProposal[], view: SlaView): SlaProposal[] {
  const match: Record<SlaView, (p: SlaProposal) => boolean> = {
    'Waiting for approval': (p) => p.status === 'pending',
    'Changes requested': (p) => p.status === 'changes' || p.status === 'draft',
    Approved: (p) => p.status === 'approved',
    Sent: (p) => p.status === 'sent' || p.status === 'accepted' || p.status === 'declined',
    All: () => true,
  }
  return list.filter(match[view]).sort((a, b) => (b.submittedAt ?? b.createdAt).localeCompare(a.submittedAt ?? a.createdAt))
}

/** What waits on this person: approvals for HR and managers; replies to their own proposals for Sales. */
export function slaInbox(state: RecruitmentState, role: Role, name: string): SlaProposal[] {
  if (can(role, 'sla.approve')) return state.proposals.filter((p) => !approvalBlock(p, role, name))
  return state.proposals.filter((p) => p.createdBy === name && (p.status === 'approved' || p.status === 'changes'))
}

// Seeded proposals for the demo.
const T = (o: Partial<SlaTerms> & Pick<SlaTerms, 'roles' | 'headcount'>): SlaTerms =>
  ({ feePct: 18, guaranteeDays: 60, paymentDays: 30, shortlistDays: 10, exclusiveDays: 0, avgSalary: 240_000, notes: '', ...o })

export const SLA_PROPOSALS: SlaProposal[] = [
  {
    id: 'sla-1', leadId: 'ld-103', company: 'Karoo Freightlines', version: 1, status: 'pending',
    terms: T({ roles: '15 dispatch & operations hires', headcount: 15, feePct: 16, guaranteeDays: 90, avgSalary: 200_000, shortlistDays: 7, notes: 'Phased: 5 hires in January, 10 by March.' }),
    createdBy: 'Cora-Lee', createdAt: '2026-12-16T14:40', submittedAt: '2026-12-16T15:10',
    history: [{ at: '2026-12-16T15:10', by: 'Cora-Lee', text: 'Sent for approval' }, { at: '2026-12-16T14:40', by: 'Cora-Lee', text: 'Drafted' }],
  },
  {
    id: 'sla-2', leadId: 'ld-101', company: 'Highveld Forge Works', version: 2, status: 'pending',
    terms: T({ roles: 'Maintenance team of 8', headcount: 8, feePct: 13, guaranteeDays: 90, exclusiveDays: 45, avgSalary: 420_000, notes: '90-day guarantee on the 3 senior roles, 60 days on the rest.' }),
    createdBy: 'Cora-Lee', createdAt: '2026-12-15T09:00', submittedAt: '2026-12-16T17:20',
    history: [
      { at: '2026-12-16T17:20', by: 'Cora-Lee', text: 'Sent for approval. Needs a manager: fee below 15%' },
      { at: '2026-12-16T16:30', by: 'Ruth Pillay', text: 'Asked for changes: Keep 90 days for the senior roles only.' },
      { at: '2026-12-15T09:00', by: 'Cora-Lee', text: 'Drafted' },
    ],
  },
  {
    id: 'sla-3', leadId: 'ld-110', company: 'Vaal Precision Engineering', version: 1, status: 'sent',
    terms: T({ roles: 'CNC operators and QC inspectors', headcount: 6, feePct: 17, avgSalary: 300_000 }),
    createdBy: 'Lesedi Dlamini', createdAt: '2026-12-12T10:00', submittedAt: '2026-12-12T10:30', reviewedBy: 'Naledi Khumalo', reviewedAt: '2026-12-12T13:05', sentAt: '2026-12-15T08:40',
    history: [
      { at: '2026-12-15T08:40', by: 'Lesedi Dlamini', text: 'Sent to the client' },
      { at: '2026-12-12T13:05', by: 'Naledi Khumalo', text: 'Approved' },
      { at: '2026-12-12T10:30', by: 'Lesedi Dlamini', text: 'Sent for approval' },
      { at: '2026-12-12T10:00', by: 'Lesedi Dlamini', text: 'Drafted' },
    ],
  },
]
