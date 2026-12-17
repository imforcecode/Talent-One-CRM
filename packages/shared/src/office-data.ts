// Seed mail, calendar and tasks for Management and IT Admin. They get their
// own, never the recruiter's: candidate mail stays with Recruitment.

import type { CalendarEvent, MailMessage, Recipient, Task } from './types'

export const MGMT_ME: Recipient = { name: 'Ruth Pillay', email: 'ruth.pillay@talentone.example' }
export const MGMT_SIGNATURE = 'Kind regards,\nRuth Pillay\nManaging Director · Talent One\n+27 31 555 0100'

export const MGMT_MESSAGES: MailMessage[] = [
  {
    id: 'mm-1', folder: 'inbox', from: 'Cora-Lee', fromEmail: 'cora-lee@talentone.example',
    to: [MGMT_ME], cc: [], attachments: [], subject: 'Highveld Forge Works: terms need your approval', at: '2026-12-16T11:20',
    body: 'Hi Ruth,\n\nHighveld Forge Works asked for a 13% fee for their maintenance team of 8. That is below our policy, so it needs you. The proposal is waiting in the CRM.\n\nCora-Lee',
    unread: true, flagged: true, category: 'Internal', links: [{ kind: 'lead', id: 'ld-101' }],
  },
  {
    id: 'mm-2', folder: 'inbox', from: 'Naledi Khumalo', fromEmail: 'naledi.khumalo@talentone.example',
    to: [MGMT_ME], cc: [], attachments: [], subject: 'Companies hiring this week', at: '2026-12-15T17:10',
    body: 'Hi Ruth,\n\nThe scout found 22 posts last week. We handed 4 companies to Sales, and Karoo Freightlines is now at proposal stage.\n\nNaledi',
    unread: false, flagged: false, category: 'Internal', links: [{ kind: 'lead', id: 'ld-103' }],
  },
]

export const MGMT_EVENTS: CalendarEvent[] = [
  { id: 'me-1', date: '2026-12-16', start: '08:30', end: '09:00', kind: 'admin', title: 'Weekly sales review', with: 'Sales team', where: 'Boardroom', links: [] },
  { id: 'me-2', date: '2026-12-17', start: '14:00', end: '14:45', kind: 'admin', title: 'Q1 targets', with: 'Cora-Lee, Naledi Khumalo', where: 'Microsoft Teams', links: [] },
]

export const MGMT_TASKS: Task[] = [
  { id: 'mt-1', title: 'Approve Highveld Forge Works terms', due: '2026-12-16', priority: 'High', done: false, links: [{ kind: 'lead', id: 'ld-101' }] },
  { id: 'mt-2', title: 'Sign off Q1 sales targets', due: '2026-12-18', priority: 'Normal', done: false, links: [] },
]

export const IT_ME: Recipient = { name: 'Thabo Nkosi', email: 'thabo.nkosi@talentone.example' }
export const IT_SIGNATURE = 'Kind regards,\nThabo Nkosi\nIT Administrator · Talent One\n+27 31 555 0190'

export const IT_MESSAGES: MailMessage[] = [
  {
    id: 'im-1', folder: 'inbox', from: 'Ruth Pillay', fromEmail: 'ruth.pillay@talentone.example',
    to: [IT_ME], cc: [], attachments: [], subject: 'New recruiter starting in January', at: '2026-12-16T09:05',
    body: 'Hi Thabo,\n\nWe have a new recruiter starting on 6 January. Please set up their Microsoft 365 account and add them to the CRM with the Recruitment role.\n\nRuth',
    unread: true, flagged: true, category: 'Internal', links: [],
  },
  {
    id: 'im-2', folder: 'inbox', from: 'Microsoft 365', fromEmail: 'no-reply@microsoft.example',
    to: [IT_ME], cc: [], attachments: [], subject: 'Sign-in report for last week', at: '2026-12-15T06:00',
    body: 'All sign-ins to the CRM used two-factor sign-in. 1 blocked attempt from an account outside your organisation.',
    unread: false, flagged: false, category: 'Internal', links: [],
  },
]

export const IT_EVENTS: CalendarEvent[] = [
  { id: 'ie-1', date: '2026-12-17', start: '10:00', end: '10:30', kind: 'admin', title: 'Backup restore test', with: 'IT', where: 'Server room', links: [] },
]

export const IT_TASKS: Task[] = [
  { id: 'it-1', title: 'Switch off Jacques Botha’s access', due: '2026-12-16', priority: 'High', done: true, links: [] },
  { id: 'it-2', title: 'Add the new recruiter for 6 January', due: '2026-12-19', priority: 'Normal', done: false, links: [] },
]
