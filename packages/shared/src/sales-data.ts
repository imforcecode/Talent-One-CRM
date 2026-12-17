// Sample Sales data: leads, clients, campaigns and the sales executive's own
// mailbox, calendar and calls. Every company and person here is fictional.
// When the API exists, the reducer in sales.ts applies the server's answers.

import type {
  Activity, CalendarEvent, CallRecord, Campaign, Client, Lead, MailMessage, Recipient, Task,
} from './types'

export interface SalesRep {
  id: string
  name: string
  initials: string
  color: string
  team: string
}

/** The Sales team. Cora-Lee is the signed-in sales executive in the demo. */
export const SALES_TEAM: SalesRep[] = [
  { id: 'u-kabelo', name: 'Cora-Lee', initials: 'CL', color: '#0F766E', team: 'Sales Team A' },
  { id: 'u-lesedi', name: 'Lesedi Dlamini', initials: 'LD', color: '#7C3AED', team: 'Sales Team A' },
  { id: 'u-zinhle', name: 'Zinhle Mahlangu', initials: 'ZM', color: '#B45309', team: 'Sales Team B' },
  { id: 'u-ryan', name: 'Ryan Govender', initials: 'RG', color: '#BE185D', team: 'Sales Team B' },
]

export const SALES_ME: Recipient = { name: 'Cora-Lee', email: 'cora-lee@talentone.example' }
export const SALES_SIGNATURE = 'Kind regards,\nCora-Lee\nSales Executive · Talent One'

const act = (id: string, at: string, kind: Activity['kind'], text: string, by = 'Cora-Lee'): Activity => ({ id, at, kind, text, by })

export const LEADS: Lead[] = [
  {
    id: 'ld-101', company: 'Highveld Forge Works', sector: 'Heavy manufacturing', city: 'Vanderbijlpark',
    contact: { name: 'Zanele Khumalo', title: 'Head of Operations', email: 'zanele.khumalo@highveldforge.example', phone: '' },
    stage: 'negotiation', value: 1150000, roles: 'Maintenance team of 8', nextStep: 'Contract review call', nextDue: '2026-12-17', nextTime: '10:00',
    ownerId: 'u-kabelo', source: 'Manager', handedOverBy: 'Ruth Pillay', hot: true, createdAt: '2026-10-28',
    activity: [
      act('a-101-3', '2026-12-15T15:20', 'call', 'Budget signed off for the full maintenance team. They want monthly placement reports.'),
      act('a-101-2', '2026-12-08T09:00', 'stage', 'Moved to Negotiation'),
      act('a-101-1', '2026-10-28T08:30', 'created', 'Handed over by Ruth Pillay', 'Ruth Pillay'),
    ],
  },
  {
    id: 'ld-102', company: 'Umvoti Water Services', sector: 'Utilities', city: 'Pietermaritzburg',
    contact: { name: 'Nadia Patel', title: 'Engineering Manager', email: 'nadia.patel@umvotiwater.example', phone: '+27 33 555 0172' },
    stage: 'qualified', value: 560000, roles: '3 C&I technicians', nextStep: 'Discovery meeting', nextDue: '2026-12-18', nextTime: '11:00',
    ownerId: 'u-kabelo', source: 'Market search', hot: true, createdAt: '2026-11-19',
    activity: [
      act('a-102-2', '2026-12-10T11:40', 'call', 'Confirmed three C&I vacancies for the new treatment works. Keen to meet.'),
      act('a-102-1', '2026-11-19T09:15', 'created', 'Found by the lead spotter: new treatment works opening in March'),
    ],
  },
  {
    id: 'ld-103', company: 'Karoo Freightlines', sector: 'Logistics & fleet', city: 'Kimberley',
    contact: { name: 'Derrick van Wyk', title: 'Fleet Director', email: 'derrick.vanwyk@karoofreight.example', phone: '+27 53 555 0184' },
    stage: 'proposal', value: 240000, roles: '15 dispatch & operations hires', nextStep: 'Send SLA proposal', nextDue: '2026-12-16',
    ownerId: 'u-kabelo', source: 'HR handoff', handedOverBy: 'Naledi Khumalo', hot: true, createdAt: '2026-11-25',
    activity: [
      act('a-103-2', '2026-12-16T10:45', 'call', 'Need 15 operations and dispatch hires before February. Promised an SLA proposal this afternoon.'),
      act('a-103-1', '2026-11-25T14:15', 'created', 'Handed over by Naledi Khumalo (HR)', 'Naledi Khumalo'),
    ],
  },
  {
    id: 'ld-104', company: 'Bayside Logistics', sector: 'Logistics', city: "Richards Bay",
    contact: { name: 'Sello Mabuza', title: 'Workshop Manager', email: 'sello.mabuza@baysidelogistics.example', phone: '+27 35 555 0119' },
    stage: 'qualified', value: 270000, roles: 'Diesel mechanics', nextStep: 'Send capability deck', nextDue: '2026-12-21',
    ownerId: 'u-kabelo', source: 'Referral', hot: false, createdAt: '2026-12-01',
    activity: [act('a-104-1', '2026-12-01T10:00', 'created', 'Referred by Midlands Dairy Co.')],
  },
  {
    id: 'ld-105', company: 'Tugela Paper Mills', sector: 'Paper & packaging', city: 'Mandeni',
    contact: { name: 'Gugu Ntuli', title: 'HR Business Partner', email: 'gugu.ntuli@tugelapaper.example', phone: '+27 32 555 0150' },
    stage: 'contacted', value: 310000, roles: '2 fitters, 1 boilermaker', nextStep: 'Follow-up email', nextDue: '2026-12-14',
    ownerId: 'u-kabelo', source: 'Inbound', hot: false, createdAt: '2026-12-04',
    activity: [
      act('a-105-2', '2026-12-09T13:10', 'email', 'Sent our artisan rates and a sample shortlist.'),
      act('a-105-1', '2026-12-04T08:05', 'created', 'Filled in the website contact form'),
    ],
  },
  {
    id: 'ld-106', company: 'Cape Orchard Foods', sector: 'Food processing', city: 'Paarl',
    contact: { name: 'Marc Jacobs', title: 'Plant Manager', email: 'marc.jacobs@capeorchard.example', phone: '+27 21 555 0133' },
    stage: 'new', value: 145000, roles: 'Seasonal line supervisors', nextStep: 'First call', nextDue: '2026-12-16',
    ownerId: 'u-kabelo', source: 'HR handoff', handedOverBy: 'Naledi Khumalo', hot: false, createdAt: '2026-12-15',
    activity: [act('a-106-1', '2026-12-15T16:30', 'created', 'Handed over by Naledi Khumalo (HR): verified contact, expanding for harvest', 'Naledi Khumalo')],
  },
  {
    id: 'ld-107', company: 'Dragon Peaks Agro', sector: 'Agri-processing', city: 'Estcourt',
    contact: { name: 'Pieter Botha', title: 'Managing Director', email: 'pieter.botha@dragonpeaks.example', phone: '' },
    stage: 'new', value: 190000, roles: 'Millwright and 2 electricians', nextStep: 'Intro email', nextDue: '2026-12-17',
    ownerId: 'u-kabelo', source: 'HR handoff', handedOverBy: 'Naledi Khumalo', hot: false, createdAt: '2026-12-16',
    activity: [act('a-107-1', '2026-12-16T07:50', 'created', 'Handed over by Naledi Khumalo (HR). No phone number on file yet.', 'Naledi Khumalo')],
  },
  {
    id: 'ld-108', company: 'Umhlanga Cold Chain', sector: 'Cold storage', city: 'Durban',
    contact: { name: 'Ashwin Moodley', title: 'Operations Director', email: 'ashwin.moodley@umhlangacold.example', phone: '+27 31 555 0161' },
    stage: 'contacted', value: 195000, roles: 'Refrigeration technicians', nextStep: 'Book site visit', nextDue: '2026-12-19',
    ownerId: 'u-kabelo', source: 'Market search', hot: false, createdAt: '2026-12-02',
    activity: [act('a-108-1', '2026-12-02T12:00', 'created', 'Found by the lead spotter: second warehouse opening in Q2')],
  },
  {
    id: 'ld-109', company: 'Blyde Valley AgroTech', sector: 'Agri-tech', city: 'Hoedspruit',
    contact: { name: 'Annelie Smit', title: 'Founder', email: 'annelie@blydevalley.example', phone: '' },
    stage: 'new', value: 165000, roles: 'Irrigation technicians', nextStep: '', nextDue: '',
    ownerId: 'u-kabelo', source: 'Market search', hot: false, createdAt: '2026-12-11',
    activity: [act('a-109-1', '2026-12-11T09:30', 'created', 'Found by the lead spotter')],
  },
  {
    id: 'ld-110', company: 'Vaal Precision Engineering', sector: 'Engineering', city: 'Vereeniging',
    contact: { name: 'Johan Pretorius', title: 'Production Manager', email: 'johan.pretorius@vaalprecision.example', phone: '+27 16 555 0127' },
    stage: 'proposal', value: 420000, roles: 'CNC operators and QC inspectors', nextStep: 'Await sign-off', nextDue: '2026-12-22',
    ownerId: 'u-lesedi', source: 'Market search', hot: false, createdAt: '2026-11-03',
    activity: [act('a-110-1', '2026-11-03T10:00', 'created', 'Found by the lead spotter', 'Lesedi Dlamini')],
  },
  {
    id: 'ld-111', company: 'Nelson Bay Port Services', sector: 'Ports & shipping', city: 'Gqeberha',
    contact: { name: 'Lwazi Ngcobo', title: 'Technical Manager', email: 'lwazi.ngcobo@nelsonbayport.example', phone: '+27 41 555 0108' },
    stage: 'qualified', value: 380000, roles: 'Shift electricians', nextStep: 'Rates call', nextDue: '2026-12-18',
    ownerId: 'u-zinhle', source: 'Manager', handedOverBy: 'Ruth Pillay', hot: false, createdAt: '2026-11-14',
    activity: [act('a-111-1', '2026-11-14T10:00', 'created', 'Handed over by Ruth Pillay', 'Ruth Pillay')],
  },
  {
    id: 'ld-112', company: 'Karoo Mining Supplies', sector: 'Mining', city: 'Kimberley',
    contact: { name: 'Elsabe Nel', title: 'HR Director', email: 'elsabe.nel@karoomining.example', phone: '+27 53 555 0141' },
    stage: 'won', value: 980000, roles: '12 artisans', nextStep: 'Hand over to Recruitment', nextDue: '',
    ownerId: 'u-kabelo', source: 'Referral', hot: false, createdAt: '2026-10-06', closedAt: '2026-12-09',
    activity: [
      act('a-112-2', '2026-12-09T15:00', 'stage', 'Won. Signed a 12-month agreement for 12 artisans.'),
      act('a-112-1', '2026-10-06T09:00', 'created', 'Referred by Hilton Engineering'),
    ],
  },
  {
    id: 'ld-113', company: 'Msunduzi Motor Group', sector: 'Automotive', city: 'Pietermaritzburg',
    contact: { name: 'Faith Zungu', title: 'Group HR Manager', email: 'faith.zungu@msunduzimotor.example', phone: '+27 33 555 0190' },
    stage: 'won', value: 320000, roles: 'Diesel and auto electricians', nextStep: '', nextDue: '',
    ownerId: 'u-kabelo', source: 'Inbound', hot: false, createdAt: '2026-09-22', closedAt: '2026-11-20',
    activity: [act('a-113-1', '2026-11-20T12:00', 'stage', 'Won')],
  },
  {
    id: 'ld-114', company: 'Lowveld Citrus Co-op', sector: 'Agriculture', city: 'Nelspruit',
    contact: { name: 'Thomas Mahlaba', title: 'General Manager', email: 'thomas.mahlaba@lowveldcitrus.example', phone: '+27 13 555 0177' },
    stage: 'lost', value: 220000, roles: 'Packhouse supervisors', nextStep: '', nextDue: '',
    ownerId: 'u-kabelo', source: 'Market search', hot: false, createdAt: '2026-10-12', closedAt: '2026-12-02', lostReason: 'Hiring in-house this season',
    activity: [act('a-114-1', '2026-12-02T10:00', 'stage', 'Lost: hiring in-house this season')],
  },
]

export const CLIENTS: Client[] = [
  {
    id: 'cl-1', company: 'Midlands Dairy Co.', sector: 'Food & beverage', city: 'Howick',
    contacts: [
      { name: 'Thandi Dlamini', title: 'HR Manager', email: 'thandi.dlamini@midlandsdairy.example', phone: '+27 33 555 0144' },
      { name: 'Pieter van Wyk', title: 'Engineering Manager', email: 'pieter.vanwyk@midlandsdairy.example', phone: '+27 33 555 0145' },
    ],
    since: '2024-03-01', ownerId: 'u-kabelo', terms: '12% of annual salary · 60-day guarantee', renewal: '2027-02-28',
    placementsYtd: 9, revenueYtd: 412000, health: 'Healthy', requestedRoles: [],
    activity: [act('a-c1-1', '2026-12-15T16:05', 'note', 'Happy with the millwright shortlist. Interviews on site Thursday.')],
  },
  {
    id: 'cl-2', company: 'Hilton Engineering', sector: 'Manufacturing', city: 'Durban',
    contacts: [{ name: 'Mark Reddy', title: 'Operations Manager', email: 'mark.reddy@hiltoneng.example', phone: '+27 31 555 0198' }],
    since: '2023-08-15', ownerId: 'u-kabelo', terms: '13% of annual salary · 90-day guarantee', renewal: '2027-01-15',
    placementsYtd: 7, revenueYtd: 338500, health: 'Watch', requestedRoles: ['6 artisans for the 2027 expansion'],
    activity: [act('a-c2-1', '2026-12-11T10:20', 'call', 'Budget for the instrument technician approved. Asked for revised rates on the expansion roles.')],
  },
  {
    id: 'cl-3', company: 'Coastal Packaging', sector: 'Packaging', city: 'Pinetown',
    contacts: [{ name: 'Rajesh Govender', title: 'Plant Manager', email: 'rajesh.govender@coastalpack.example', phone: '+27 31 555 0112' }],
    since: '2025-05-20', ownerId: 'u-lesedi', terms: '12% of annual salary · 60-day guarantee', renewal: '2026-12-31',
    placementsYtd: 4, revenueYtd: 151000, health: 'At risk', requestedRoles: [],
    activity: [act('a-c3-1', '2026-11-28T09:00', 'note', 'Agreement ends 31 Dec. They are comparing two other agencies.', 'Lesedi Dlamini')],
  },
  {
    id: 'cl-4', company: 'Karoo Mining Supplies', sector: 'Mining', city: 'Kimberley',
    contacts: [{ name: 'Elsabe Nel', title: 'HR Director', email: 'elsabe.nel@karoomining.example', phone: '+27 53 555 0141' }],
    since: '2026-12-09', ownerId: 'u-kabelo', terms: '11% of annual salary · 60-day guarantee', renewal: '2027-12-08',
    placementsYtd: 0, revenueYtd: 0, health: 'Healthy', requestedRoles: ['12 artisans (fitters, boilermakers, electricians)'], leadId: 'ld-112',
    activity: [act('a-c4-1', '2026-12-09T15:00', 'note', 'Agreement signed. Recruitment briefed on the first four roles.')],
  },
  {
    id: 'cl-5', company: 'Msunduzi Motor Group', sector: 'Automotive', city: 'Pietermaritzburg',
    contacts: [{ name: 'Faith Zungu', title: 'Group HR Manager', email: 'faith.zungu@msunduzimotor.example', phone: '+27 33 555 0190' }],
    since: '2026-11-20', ownerId: 'u-kabelo', terms: '12% of annual salary · 60-day guarantee', renewal: '2027-11-19',
    placementsYtd: 1, revenueYtd: 38400, health: 'Healthy', requestedRoles: [], leadId: 'ld-113',
    activity: [act('a-c5-1', '2026-12-05T11:00', 'note', 'First placement started: auto electrician in Pietermaritzburg.')],
  },
  {
    id: 'cl-6', company: 'Zululand Timber Mills', sector: 'Forestry', city: 'Eshowe',
    contacts: [{ name: 'Bheki Mthethwa', title: 'Mill Manager', email: 'bheki.mthethwa@zululandtimber.example', phone: '+27 35 555 0166' }],
    since: '2022-06-01', ownerId: 'u-zinhle', terms: '12% of annual salary · 60-day guarantee', renewal: '2027-05-31',
    placementsYtd: 6, revenueYtd: 244800, health: 'Healthy', requestedRoles: [],
    activity: [],
  },
]

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'cp-1', name: 'Q1 artisan availability', subject: 'Artisans available for your January start-up',
    body: 'Hi {{first_name}},\n\nWe have trade-tested fitters, electricians and millwrights ready to start in January. If {{company}} has shutdown or start-up work planned, I can send a shortlist within 48 hours.\n\n' + SALES_SIGNATURE,
    audience: { stages: ['contacted', 'qualified', 'proposal'], sector: '', clients: true }, status: 'Sent', sendAt: '2026-12-08T08:00',
    recipients: 46, opened: 29, replied: 7, ownerId: 'u-kabelo',
  },
  {
    id: 'cp-2', name: 'Year-end check-in', subject: 'Planning your 2027 hiring',
    body: 'Hi {{first_name}},\n\nBefore the year closes, would a 15-minute call help plan {{company}}\'s technical hiring for 2027? I can share what we are seeing on artisan rates in KZN and Gauteng.\n\n' + SALES_SIGNATURE,
    audience: { stages: [], sector: '', clients: true }, status: 'Scheduled', sendAt: '2026-12-18T08:00',
    recipients: 6, opened: 0, replied: 0, ownerId: 'u-kabelo',
  },
  {
    id: 'cp-3', name: 'Shutdown maintenance crews', subject: 'Crews for your shutdown season',
    body: 'Hi {{first_name}},\n\nWe place full maintenance crews for planned shutdowns, with safety files ready. Shall I send our crew rates for {{company}}?\n\n' + SALES_SIGNATURE,
    audience: { stages: ['new', 'contacted'], sector: '', clients: false }, status: 'Sent', sendAt: '2026-11-17T08:30',
    recipients: 31, opened: 17, replied: 3, ownerId: 'u-kabelo',
  },
  {
    id: 'cp-4', name: 'POPIA-ready recruitment', subject: 'How we keep candidate data POPIA-compliant',
    body: 'Hi {{first_name}},\n\nClients often ask how we handle candidate data. Here is a one-page summary of our POPIA controls, for {{company}}\'s files.\n\n' + SALES_SIGNATURE,
    audience: { stages: ['qualified', 'proposal', 'negotiation'], sector: '', clients: false }, status: 'Draft',
    recipients: 0, opened: 0, replied: 0, ownerId: 'u-kabelo',
  },
]

// ---------------------------------------------------------------------------
// The sales executive's own workspace: mail, calendar, tasks and calls.

export const SALES_MESSAGES: MailMessage[] = [
  {
    id: 'sm-1', folder: 'inbox', from: 'Zanele Khumalo · Highveld Forge Works', fromEmail: 'zanele.khumalo@highveldforge.example',
    to: [SALES_ME], cc: [], attachments: [{ name: 'Highveld Forge redlines.pdf', size: 184000 }],
    subject: 'Re: Service agreement draft', at: '2026-12-16T08:40',
    body: 'Hi Cora-Lee,\n\nOur legal team has marked up the agreement. The main point is the guarantee period: we need 90 days for the senior roles. Can we go through it tomorrow at 10:00?\n\nRegards,\nZanele',
    unread: true, flagged: true, category: 'Client', links: [{ kind: 'lead', id: 'ld-101' }],
    draft: 'Hi Zanele,\n\nThanks for the redlines. 10:00 tomorrow works. I will bring a proposal for a 90-day guarantee on the senior roles and 60 days for the rest.\n\nKind regards,\nCora-Lee',
  },
  {
    id: 'sm-2', folder: 'inbox', from: 'Naledi Khumalo', fromEmail: 'naledi.khumalo@talentone.example',
    to: [SALES_ME], cc: [], attachments: [],
    subject: 'Two new leads for you', at: '2026-12-16T07:55',
    body: 'Hi Cora-Lee,\n\nI have handed over Cape Orchard Foods and Dragon Peaks Agro. Both contacts are verified. Dragon Peaks has no phone number yet, so email is best.\n\nNaledi',
    unread: true, flagged: false, category: 'Internal', links: [{ kind: 'lead', id: 'ld-106' }, { kind: 'lead', id: 'ld-107' }],
  },
  {
    id: 'sm-3', folder: 'inbox', from: 'Mark Reddy · Hilton Engineering', fromEmail: 'mark.reddy@hiltoneng.example',
    to: [SALES_ME], cc: [], attachments: [],
    subject: 'Revised rates for the expansion', at: '2026-12-15T14:10',
    body: 'Hi Cora-Lee,\n\nCould you send revised rates for the six artisan roles for our 2027 expansion? We are finalising the budget this week.\n\nThanks,\nMark',
    unread: true, flagged: false, category: 'Client', links: [{ kind: 'client', id: 'cl-2' }],
    draft: 'Hi Mark,\n\nHappy to. For six roles we can offer 12% instead of 13%, with the 90-day guarantee unchanged. I will send the full rate card today.\n\nKind regards,\nCora-Lee',
  },
  {
    id: 'sm-4', folder: 'inbox', from: 'Gugu Ntuli · Tugela Paper Mills', fromEmail: 'gugu.ntuli@tugelapaper.example',
    to: [SALES_ME], cc: [], attachments: [],
    subject: 'Re: Artisan rates', at: '2026-12-12T09:25',
    body: 'Hi Cora-Lee,\n\nThanks for the rates. We are reviewing them with finance and will come back to you next week.\n\nGugu',
    unread: false, flagged: false, category: 'Client', links: [{ kind: 'lead', id: 'ld-105' }],
  },
  {
    id: 'sm-5', folder: 'inbox', from: 'Rajesh Govender · Coastal Packaging', fromEmail: 'rajesh.govender@coastalpack.example',
    to: [SALES_ME], cc: [], attachments: [],
    subject: 'Agreement renewal', at: '2026-12-11T16:00',
    body: 'Hi Cora-Lee,\n\nOur agreement ends at the end of the month. Before we renew, can you send last year\'s placement report?\n\nRajesh',
    unread: false, flagged: true, category: 'Client', links: [{ kind: 'client', id: 'cl-3' }],
  },
  {
    id: 'sm-6', folder: 'sent', from: SALES_ME.name, fromEmail: SALES_ME.email,
    to: [{ name: 'Nadia Patel', email: 'nadia.patel@umvotiwater.example' }], cc: [], attachments: [],
    subject: 'Discovery meeting on Friday', at: '2026-12-10T12:05',
    body: 'Hi Nadia,\n\nThanks for the call. I have booked Friday 11:00 for us to go through the three C&I roles.\n\n' + SALES_SIGNATURE,
    unread: false, flagged: false, category: 'Client', links: [{ kind: 'lead', id: 'ld-102' }],
  },
]

export const SALES_EVENTS: CalendarEvent[] = [
  { id: 'se-1', date: '2026-12-14', start: '09:00', end: '09:30', kind: 'admin', title: 'Sales pipeline review', with: 'Sales Team A', where: 'Microsoft Teams', links: [] },
  { id: 'se-2', date: '2026-12-16', start: '10:45', end: '11:00', kind: 'call', title: 'Ramp-up call', with: 'Karoo Freightlines', where: 'Phone', links: [{ kind: 'lead', id: 'ld-103' }] },
  { id: 'se-3', date: '2026-12-16', start: '14:00', end: '14:30', kind: 'client', title: 'Renewal check-in', with: 'Coastal Packaging', where: 'Microsoft Teams', links: [{ kind: 'client', id: 'cl-3' }] },
  { id: 'se-4', date: '2026-12-16', start: '16:00', end: '16:30', kind: 'review', title: 'Proposal review with Ruth', with: 'Ruth Pillay', where: 'Boardroom', links: [{ kind: 'lead', id: 'ld-101' }] },
  { id: 'se-5', date: '2026-12-17', start: '10:00', end: '11:00', kind: 'client', title: 'Contract review call', with: 'Highveld Forge Works', where: 'Microsoft Teams', links: [{ kind: 'lead', id: 'ld-101' }] },
  { id: 'se-6', date: '2026-12-18', start: '11:00', end: '12:00', kind: 'client', title: 'Discovery meeting', with: 'Umvoti Water Services', where: 'On site · Pietermaritzburg', links: [{ kind: 'lead', id: 'ld-102' }] },
  { id: 'se-7', date: '2026-12-18', start: '15:00', end: '15:30', kind: 'call', title: 'Rates call', with: 'Nelson Bay Port Services', where: 'Phone', links: [{ kind: 'lead', id: 'ld-111' }] },
]

export const SALES_TASKS: Task[] = [
  { id: 'st-1', title: 'Send revised rates to Hilton Engineering', due: '2026-12-16', priority: 'High', done: false, links: [{ kind: 'client', id: 'cl-2' }] },
  { id: 'st-2', title: 'Placement report for Coastal Packaging renewal', due: '2026-12-15', priority: 'High', done: false, links: [{ kind: 'client', id: 'cl-3' }] },
  { id: 'st-3', title: 'Brief Recruitment on Karoo Mining artisan roles', due: '2026-12-10', priority: 'Normal', done: true, links: [{ kind: 'client', id: 'cl-4' }] },
  { id: 'st-4', title: 'Update Q1 forecast for Ruth', due: '2026-12-18', priority: 'Normal', done: false, links: [] },
]

export const SALES_CALLS: CallRecord[] = [
  {
    id: 'scall-1', direction: 'Outgoing', contact: 'Derrick van Wyk · Karoo Freightlines', number: '+27 53 555 0184',
    date: '2026-12-16', time: '10:45', duration: 738, links: [{ kind: 'lead', id: 'ld-103' }], recorded: true,
    summary: 'Karoo Freightlines needs 15 operations and dispatch hires across their Gauteng and KZN depots before February. Cora-Lee promised an SLA proposal this afternoon.',
    actions: ['Send the SLA proposal to Derrick', 'Ask Recruitment for dispatch candidate availability'],
    transcript: [
      { at: 0, speaker: 'Cora-Lee', text: 'Hi Derrick, Cora-Lee from Talent One. This call is recorded for our notes, as we agreed. How is the Q1 ramp-up looking?' },
      { at: 9, speaker: 'Derrick', text: 'Busy. We need fifteen operations and dispatch people before February.' },
      { at: 134, speaker: 'Derrick', text: 'Mostly Gauteng, but four of them for the Durban depot.' },
      { at: 590, speaker: 'Cora-Lee', text: 'I will share a tailored SLA proposal this afternoon.' },
    ],
    notes: '',
  },
  {
    id: 'scall-2', direction: 'Incoming', contact: 'Zanele Khumalo · Highveld Forge Works', number: '+27 16 555 0101',
    date: '2026-12-15', time: '15:20', duration: 415, links: [{ kind: 'lead', id: 'ld-101' }], recorded: true,
    summary: 'Budget is approved for the full maintenance team. Zanele wants monthly placement reports and a longer guarantee on senior roles.',
    actions: ['Prepare a 90-day guarantee option'],
    transcript: [
      { at: 0, speaker: 'Zanele', text: 'Cora-Lee, good news, the budget is approved.' },
      { at: 15, speaker: 'Cora-Lee', text: 'Great. For all eight roles?' },
      { at: 20, speaker: 'Zanele', text: 'Yes. We would like monthly placement reports.' },
      { at: 270, speaker: 'Cora-Lee', text: 'Noted, we will include weekly progress snapshots too.' },
    ],
    notes: '',
  },
  {
    id: 'scall-3', direction: 'Missed', contact: 'Ashwin Moodley · Umhlanga Cold Chain', number: '+27 31 555 0161',
    date: '2026-12-16', time: '08:12', duration: 0, links: [{ kind: 'lead', id: 'ld-108' }], recorded: false, notes: '',
  },
  {
    id: 'scall-4', direction: 'Outgoing', contact: 'Nadia Patel · Umvoti Water Services', number: '+27 33 555 0172',
    date: '2026-12-10', time: '11:40', duration: 522, links: [{ kind: 'lead', id: 'ld-102' }], recorded: true,
    summary: 'Three C&I technician vacancies for the new treatment works opening in March. Discovery meeting booked for Friday.',
    actions: ['Send meeting invite for Friday 11:00'],
    transcript: [
      { at: 0, speaker: 'Cora-Lee', text: 'Hi Nadia, Cora-Lee from Talent One. Do you have a few minutes?' },
      { at: 7, speaker: 'Nadia', text: 'Yes, go ahead.' },
      { at: 60, speaker: 'Nadia', text: 'We need three C&I technicians for the new works.' },
    ],
    notes: '',
  },
]

/** Weekly activity for the dashboard chart, oldest first. */
export const SALES_TREND = {
  weeks: ['26 Oct', '2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec', '14 Dec'],
  series: [
    { id: 'new', label: 'New leads', color: '#257de0', values: [6, 8, 5, 9, 7, 10, 8, 11] },
    { id: 'contacted', label: 'Contacted', color: '#f47230', values: [4, 5, 6, 6, 5, 8, 7, 9] },
    { id: 'proposals', label: 'Proposals sent', color: '#00b894', values: [1, 2, 2, 3, 2, 3, 4, 3] },
    { id: 'won', label: 'Deals won', color: '#f2a600', values: [0, 1, 0, 1, 1, 0, 1, 0] },
  ],
}
