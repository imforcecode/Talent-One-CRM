// Fictional companies the job post scout "found" hiring online, plus Naledi's
// (HR) own workspace. Every company, person and address here is made up.

import type { CalendarEvent, JobSignal, MailMessage, Recipient, Task } from './types'

export const HR_ME: Recipient = { name: 'Naledi Khumalo', email: 'naledi.khumalo@talentone.example' }
export const HR_SIGNATURE = 'Kind regards,\nNaledi Khumalo\nHR Manager · Talent One\n+27 31 555 0130'

type Seed = Omit<JobSignal, 'status'> & { status?: JobSignal['status'] }
const sig = (s: Seed): JobSignal => ({ status: 'new', ...s })

export const JOB_SIGNALS: JobSignal[] = [
  sig({
    id: 'sg-1', company: 'Ladysmith Rail Engineering', sector: 'Rail & heavy engineering', city: 'Ladysmith',
    roles: '5 diesel mechanics', headcount: 5, source: 'Company website', sourceDetail: 'Careers page, posted again after 3 weeks',
    url: 'https://ladysmithrail.example/careers/diesel-mechanics', postedAt: '2026-12-16T06:10', foundAt: '2026-12-16T06:25',
    contact: { name: 'Thulani Mabaso', title: 'Workshop Manager', email: 'thulani.mabaso@ladysmithrail.example', phone: '+27 36 555 0142', foundOn: 'Named in the job post' },
    angle: 'Reposted after 3 weeks: they are struggling to fill it, and need 5 people.', poolMatches: 4, urgent: true,
  }),
  sig({
    id: 'sg-2', company: 'Bluff Marine Fabrication', sector: 'Marine fabrication', city: 'Durban',
    roles: '8 boilermakers and coded welders', headcount: 8, source: 'News', sourceDetail: 'Business news: new dry-dock contract announced',
    url: 'https://news.example/bluff-marine-drydock-contract', postedAt: '2026-12-16T05:40', foundAt: '2026-12-16T06:02',
    contact: { name: 'Priya Naicker', title: 'Operations Director', email: 'priya.naicker@bluffmarine.example', phone: '+27 31 555 0177', foundOn: 'Company website, contact page' },
    angle: 'A new contract means a hiring spike before they have posted every role. Get in first.', poolMatches: 6, urgent: true,
  }),
  sig({
    id: 'sg-3', company: 'Sibaya Coast Bakeries', sector: 'Food manufacturing', city: 'Umhlanga',
    roles: '6 shift bakers, 1 production supervisor', headcount: 7, source: 'Facebook', sourceDetail: 'Post on the company page, 41 shares',
    url: 'https://facebook.example/sibayacoastbakeries/posts/hiring', postedAt: '2026-12-15T17:30', foundAt: '2026-12-15T17:44',
    contact: { name: 'Lindiwe Ngcobo', title: 'HR Officer', email: 'careers@sibayabakeries.example', phone: '+27 31 555 0123', foundOn: 'Named in the post' },
    angle: 'Festive-season volume: they want people before 5 January.', poolMatches: 5, urgent: false,
  }),
  sig({
    id: 'sg-4', company: 'Mooi River Textiles', sector: 'Textiles', city: 'Mooi River',
    roles: '4 loom technicians', headcount: 4, source: 'LinkedIn', sourceDetail: 'Job post on LinkedIn, 2nd time this quarter',
    url: 'https://linkedin.example/jobs/mooi-river-textiles-loom-technician', postedAt: '2026-12-15T09:05', foundAt: '2026-12-15T09:20',
    contact: { name: 'Ayanda Cele', title: 'Plant Manager', email: 'ayanda.cele@mooirivertextiles.example', phone: '+27 33 555 0108', foundOn: 'Public LinkedIn profile' },
    angle: 'Second post this quarter for the same role: their own hiring isn’t working.', poolMatches: 3, urgent: true,
  }),
  sig({
    id: 'sg-5', company: 'Inanda Precision Plastics', sector: 'Plastics manufacturing', city: 'Durban',
    roles: '2 toolsetters, 1 maintenance fitter', headcount: 3, source: 'Job board', sourceDetail: 'Listing on a national job board',
    url: 'https://jobs.example/listing/inanda-precision-toolsetter', postedAt: '2026-12-14T11:00', foundAt: '2026-12-14T11:30',
    contact: { name: 'Johan Pretorius', title: 'Engineering Manager', email: 'johan.pretorius@inandaplastics.example', phone: '', foundOn: 'Company website, team page' },
    angle: 'Specialist roles that job boards rarely fill. No phone number yet, so email first.', poolMatches: 2, urgent: false,
  }),
  sig({
    id: 'sg-6', company: 'Amanzi Fresh Produce', sector: 'Agriculture & cold chain', city: 'Pietermaritzburg',
    roles: '1 cold-chain supervisor', headcount: 1, source: 'X', sourceDetail: 'Post by the managing director',
    url: 'https://x.example/amanzifresh/status/hiring', postedAt: '2026-12-14T08:15', foundAt: '2026-12-14T08:31',
    contact: { name: 'Sipho Mthembu', title: 'Managing Director', email: 'sipho@amanzifresh.example', phone: '+27 33 555 0161', foundOn: 'Company website, contact page' },
    angle: 'The MD posted it himself, so he decides. One role now, more in the packhouse in 2027.', poolMatches: 1, urgent: false,
  }),
  sig({
    id: 'sg-7', company: 'Hibiscus Coast Resorts', sector: 'Hospitality', city: 'Port Shepstone',
    roles: '3 maintenance electricians', headcount: 3, source: 'LinkedIn', sourceDetail: 'Post by the group facilities manager',
    url: 'https://linkedin.example/posts/hibiscus-coast-electricians', postedAt: '2026-12-12T10:00', foundAt: '2026-12-12T10:12',
    contact: { name: 'Grant Williams', title: 'Group Facilities Manager', email: 'grant.williams@hibiscusresorts.example', phone: '+27 39 555 0119', foundOn: 'Named in the post' },
    angle: 'Three resorts, one facilities manager: a repeat client if we fill this well.', poolMatches: 3, urgent: false,
    status: 'contacted', actedBy: 'Naledi Khumalo', actedAt: '2026-12-15T10:20',
  }),
  sig({
    id: 'sg-8', company: 'Karoo Freightlines', sector: 'Logistics & fleet', city: 'Kimberley',
    roles: '15 dispatch and operations hires', headcount: 15, source: 'Job board', sourceDetail: 'Five listings in one week',
    url: 'https://jobs.example/company/karoo-freightlines', postedAt: '2026-11-24T08:00', foundAt: '2026-11-24T08:20',
    contact: { name: 'Derrick van Wyk', title: 'Fleet Director', email: 'derrick.vanwyk@karoofreight.example', phone: '+27 53 555 0184', foundOn: 'Company website, team page' },
    angle: 'Fifteen roles at once: a volume deal.', poolMatches: 9, urgent: true,
    status: 'handed', leadId: 'ld-103', actedBy: 'Naledi Khumalo', actedAt: '2026-11-25T09:00',
  }),
  sig({
    id: 'sg-9', company: 'Umgeni Valley Quarries', sector: 'Mining & quarrying', city: 'Cato Ridge',
    roles: '2 plant operators', headcount: 2, source: 'Facebook', sourceDetail: 'Post in a local jobs group',
    url: 'https://facebook.example/groups/kzn-jobs/posts/umgeni-quarries', postedAt: '2026-12-10T13:00', foundAt: '2026-12-10T13:40',
    contact: { name: 'Bongani Zuma', title: 'Quarry Manager', email: 'bongani.zuma@umgeniquarries.example', phone: '+27 31 555 0190', foundOn: 'Company website, contact page' },
    angle: 'Small role, but a sector we don’t work in yet.', poolMatches: 0, urgent: false,
    status: 'dismissed', actedBy: 'Naledi Khumalo', actedAt: '2026-12-11T08:30', dismissReason: 'They use another agency on contract',
  }),
]

/** Found while you're signed in. The demo drops these in one by one; the real scout pushes them from the server. */
export const LIVE_SIGNALS: JobSignal[] = [
  sig({
    id: 'sg-live-1', company: 'Estcourt Meat Packers', sector: 'Food manufacturing', city: 'Estcourt',
    roles: '3 qualified butchers, 1 QC inspector', headcount: 4, source: 'LinkedIn', sourceDetail: 'Job post on LinkedIn',
    url: 'https://linkedin.example/jobs/estcourt-meat-packers-butcher', postedAt: '', foundAt: '',
    contact: { name: 'Rachel Botha', title: 'Production Manager', email: 'rachel.botha@estcourtmeat.example', phone: '+27 36 555 0133', foundOn: 'Named in the job post' },
    angle: 'Posted minutes ago: you can be the first agency to call.', poolMatches: 2, urgent: false,
  }),
  sig({
    id: 'sg-live-2', company: 'Biggarsberg Haulage', sector: 'Transport', city: 'Dundee',
    roles: '6 code 14 truck drivers', headcount: 6, source: 'Facebook', sourceDetail: 'Post on the company page',
    url: 'https://facebook.example/biggarsberghaulage/posts/drivers', postedAt: '', foundAt: '',
    contact: { name: 'Kobus Venter', title: 'Owner', email: 'kobus@biggarsberghaulage.example', phone: '+27 34 555 0105', foundOn: 'Company website, contact page' },
    angle: 'Owner-run fleet: one call reaches the decision maker.', poolMatches: 4, urgent: true,
  }),
  sig({
    id: 'sg-live-3', company: 'Howick Paper Converters', sector: 'Paper & packaging', city: 'Howick',
    roles: '2 maintenance electricians', headcount: 2, source: 'Company website', sourceDetail: 'Careers page',
    url: 'https://howickpaper.example/careers', postedAt: '', foundAt: '',
    contact: { name: 'Fatima Dawood', title: 'HR Business Partner', email: 'fatima.dawood@howickpaper.example', phone: '+27 33 555 0147', foundOn: 'Named in the job post' },
    angle: 'Near Midlands Dairy, a client we already place electricians at.', poolMatches: 3, urgent: false,
  }),
]

export const HR_MESSAGES: MailMessage[] = [
  {
    id: 'hm-1', folder: 'inbox', from: 'Grant Williams · Hibiscus Coast Resorts', fromEmail: 'grant.williams@hibiscusresorts.example',
    to: [HR_ME], cc: [], attachments: [], subject: 'Re: Maintenance electricians', at: '2026-12-16T07:40',
    body: 'Hi Naledi,\n\nThanks for the call yesterday. Yes, please send me the profiles. We would want people to start by mid-January.\n\nGrant',
    unread: true, flagged: true, category: 'Client', links: [],
    draft: 'Hi Grant,\n\nGreat, thank you. I am handing this to Kabelo in our Sales team, who will send our terms and two profiles today.\n\nKind regards,\nNaledi',
  },
  {
    id: 'hm-2', folder: 'inbox', from: 'Kabelo Mokoena', fromEmail: 'kabelo.mokoena@talentone.example',
    to: [HR_ME], cc: [], attachments: [], subject: 'Karoo Freightlines is at proposal stage', at: '2026-12-15T16:05',
    body: 'Hi Naledi,\n\nThe Karoo Freightlines lead you found is at proposal stage, 15 roles. Thanks for that one.\n\nKabelo',
    unread: false, flagged: false, category: 'Internal', links: [{ kind: 'lead', id: 'ld-103' }],
  },
]

export const HR_EVENTS: CalendarEvent[] = [
  { id: 'he-1', date: '2026-12-16', start: '09:00', end: '09:20', kind: 'admin', title: 'Lead review with Sales', with: 'Kabelo Mokoena', where: 'Microsoft Teams', links: [] },
  { id: 'he-2', date: '2026-12-17', start: '11:00', end: '11:15', kind: 'call', title: 'Call Bluff Marine Fabrication', with: 'Priya Naicker', where: 'Phone', links: [] },
]

export const HR_TASKS: Task[] = [
  { id: 'ht-1', title: 'Hand Hibiscus Coast Resorts to Sales', due: '2026-12-16', priority: 'High', done: false, links: [] },
  { id: 'ht-2', title: 'Check this week’s new job posts', due: '2026-12-16', priority: 'Normal', done: false, links: [] },
]

/** The scout's last 8 weeks before this one, for Reports. */
export const SCOUT_TREND = {
  weeks: ['19 Oct', '26 Oct', '2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec'],
  series: [
    { id: 'found', label: 'Posts found', color: '#257de0', values: [14, 17, 12, 19, 21, 18, 24, 22] },
    { id: 'contacted', label: 'Contacted', color: '#f47230', values: [6, 8, 7, 10, 12, 9, 13, 12] },
    { id: 'handed', label: 'Handed to Sales', color: '#00b894', values: [2, 3, 2, 4, 5, 3, 5, 4] },
    { id: 'won', label: 'Became clients', color: '#f2a600', values: [0, 1, 0, 1, 1, 0, 2, 1] },
  ],
}

/** Same 8 weeks, by where the post was found. */
export const SCOUT_SOURCE_HISTORY: Record<string, { found: number; contacted: number; handed: number; won: number }> = {
  LinkedIn: { found: 41, contacted: 22, handed: 8, won: 2 },
  'Company website': { found: 33, contacted: 19, handed: 7, won: 2 },
  'Job board': { found: 38, contacted: 15, handed: 5, won: 1 },
  Facebook: { found: 22, contacted: 11, handed: 4, won: 1 },
  News: { found: 9, contacted: 6, handed: 3, won: 0 },
  X: { found: 4, contacted: 4, handed: 1, won: 0 },
}

/** Why HR passed on posts over the same 8 weeks. */
export const SCOUT_DISMISS_HISTORY: Record<string, number> = {
  'They use another agency': 14,
  'Not a sector we place': 11,
  'Too small': 9,
  'Already a client': 6,
  'Post is a scam or fake': 3,
}

/** Median minutes from a post being found to HR's first call or email. */
export const SCOUT_FIRST_CONTACT_MINUTES = 38

/** Fees from clients won through HR's handoffs in the same 8 weeks. */
export const SCOUT_WON_VALUE_HISTORY = 1_140_000
