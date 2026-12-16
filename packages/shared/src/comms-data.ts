// Sample inbox, calendar, interview and call data. Nothing here is real.
// When the API exists (Microsoft Graph for mail and calendar, the phone
// system for calls), the reducer in recruitment.ts applies its answers.

import type { CalendarEvent, CallRecord, Interview, MailMessage, Task } from './types'

/** The demo's "today". Screens read dates relative to this. */
export const TODAY = '2026-12-16'

export const MESSAGES: MailMessage[] = [
  {
    id: 'm-1',
    folder: 'inbox',
    from: 'Thandi Dlamini · Midlands Dairy Co.',
    fromEmail: 'thandi.dlamini@midlandsdairy.example',
    to: 'Sne Magubane',
    subject: 'Re: Shortlist · Senior Millwright',
    at: '2026-12-16T08:12',
    body: 'Hi Sne,\n\nThanks for the shortlist. Sipho and Bongani both look strong. Can we meet them on site on Thursday? Mornings suit us best, and our engineering manager will sit in.\n\nRegards,\nThandi',
    unread: true,
    flagged: true,
    category: 'Client',
    links: [{ kind: 'job', id: 'job-0412' }, { kind: 'candidate', id: 'c-101' }, { kind: 'candidate', id: 'c-104' }],
    draft: 'Hi Thandi,\n\nThursday works. I have pencilled in Sipho at 09:00 and Bongani at 10:30 on site in Howick. I will send calendar invites once you confirm.\n\nKind regards,\nSne',
  },
  {
    id: 'm-2',
    folder: 'inbox',
    from: 'Priya Naidoo',
    fromEmail: 'priya.naidoo@mail.example',
    to: 'Sne Magubane',
    subject: 'Updated CV attached',
    at: '2026-12-15T17:40',
    body: 'Hi Sne,\n\nHere is my updated CV with the SCADA certification I finished last month. I am still keen on the instrument technician role in Pietermaritzburg.\n\nThanks,\nPriya',
    unread: true,
    flagged: false,
    category: 'Candidate',
    links: [{ kind: 'candidate', id: 'c-102' }, { kind: 'job', id: 'job-0398' }],
    draft: 'Hi Priya,\n\nThank you, your updated CV is on file and matched against the instrument technician role. I will call you tomorrow morning to book your interview.\n\nKind regards,\nSne',
  },
  {
    id: 'm-3',
    folder: 'inbox',
    from: 'Mark Reddy · Hilton Engineering',
    fromEmail: 'mark.reddy@hiltoneng.example',
    to: 'Sne Magubane',
    subject: 'Interview times for next week',
    at: '2026-12-15T11:05',
    body: 'Hi Sne,\n\nCould you send three interview slots for the instrument technician role? We would like to see Priya first.\n\nThanks,\nMark',
    unread: true,
    flagged: false,
    category: 'Client',
    links: [{ kind: 'job', id: 'job-0398' }, { kind: 'candidate', id: 'c-102' }],
    draft: 'Hi Mark,\n\nHere are three slots for next week: Tuesday 10:00, Wednesday 14:00 and Thursday 09:30. Priya Naidoo is available for all of them.\n\nKind regards,\nSne',
  },
  {
    id: 'm-4',
    folder: 'inbox',
    from: 'Tumi Masilela',
    fromEmail: 'tumi.masilela@mail.example',
    to: 'Sne Magubane',
    subject: 'Question about the shift pattern',
    at: '2026-12-14T19:22',
    body: 'Hi Sne,\n\nBefore the interview, could you tell me whether the Coastal Packaging role is on a 4-on 4-off roster or a normal week?\n\nTumi',
    unread: false,
    flagged: false,
    category: 'Candidate',
    links: [{ kind: 'candidate', id: 'c-105' }, { kind: 'job', id: 'job-0421' }],
  },
  {
    id: 'm-5',
    folder: 'inbox',
    from: 'Grace Zulu',
    fromEmail: 'grace.zulu@talentone.example',
    to: 'Sne Magubane',
    subject: 'Year-end placements report',
    at: '2026-12-14T09:00',
    body: 'Hi team,\n\nPlease update your placements in the CRM by Friday so the year-end report is right. Thanks for a great year.\n\nGrace',
    unread: false,
    flagged: false,
    category: 'Internal',
    links: [],
  },
  {
    id: 'm-6',
    folder: 'inbox',
    from: 'Karoo Mining Supplies',
    fromEmail: 'hr@karoomining.example',
    to: 'Sne Magubane',
    subject: 'Boilermaker roles on hold',
    at: '2026-12-11T14:30',
    body: 'Hi Sne,\n\nWe are holding the boilermaker roles until the 2027 budget is signed off in January. We will be in touch.\n\nKind regards,\nKaroo Mining Supplies HR',
    unread: false,
    flagged: false,
    category: 'Client',
    links: [{ kind: 'job', id: 'job-0377' }],
  },
  {
    id: 'm-7',
    folder: 'sent',
    from: 'Sne Magubane',
    fromEmail: 'sne.magubane@talentone.example',
    to: 'Thandi Dlamini · Midlands Dairy Co.',
    subject: 'Shortlist · Senior Millwright',
    at: '2026-12-15T10:15',
    body: 'Hi Thandi,\n\nPlease find the shortlist for the senior millwright role: Sipho Mthembu (97% fit) and Bongani Khumalo (91% fit). Both are trade tested with Siemens S7 experience.\n\nKind regards,\nSne',
    unread: false,
    flagged: false,
    category: 'Client',
    links: [{ kind: 'job', id: 'job-0412' }],
  },
]

export const EVENTS: CalendarEvent[] = [
  { id: 'e-1', date: '2026-12-14', start: '10:00', end: '10:30', kind: 'admin', title: 'Team stand-up', with: 'Recruitment team', where: 'Microsoft Teams', links: [] },
  { id: 'e-2', date: '2026-12-15', start: '10:00', end: '10:30', kind: 'client', title: 'Shortlist sent', with: 'Midlands Dairy Co.', links: [{ kind: 'job', id: 'job-0412' }] },
  { id: 'e-3', date: '2026-12-15', start: '15:00', end: '15:30', kind: 'call', title: 'Screening call', with: 'Ayanda Phiri', where: 'Phone', links: [{ kind: 'candidate', id: 'c-106' }] },
  { id: 'e-4', date: '2026-12-16', start: '09:30', end: '10:00', kind: 'call', title: 'Screening call', with: 'Sipho Mthembu', where: 'Phone', links: [{ kind: 'candidate', id: 'c-101' }] },
  { id: 'e-5', date: '2026-12-16', start: '11:00', end: '12:00', kind: 'interview', title: 'Interview · Maintenance Electrician', with: 'Lethabo Molefe', where: 'Microsoft Teams', links: [{ kind: 'candidate', id: 'c-103' }, { kind: 'job', id: 'job-0421' }], interviewId: 'iv-1' },
  { id: 'e-6', date: '2026-12-16', start: '14:30', end: '15:00', kind: 'review', title: 'Shortlist review', with: 'Hilton Engineering', where: 'Microsoft Teams', links: [{ kind: 'job', id: 'job-0398' }] },
  { id: 'e-7', date: '2026-12-16', start: '16:00', end: '16:30', kind: 'client', title: 'Client sync', with: 'Midlands Dairy Co.', where: 'Microsoft Teams', links: [{ kind: 'job', id: 'job-0412' }] },
  { id: 'e-8', date: '2026-12-17', start: '10:30', end: '11:30', kind: 'interview', title: 'Interview · Senior Millwright', with: 'Lethabo Molefe', where: 'On site · Howick', links: [{ kind: 'candidate', id: 'c-103' }, { kind: 'job', id: 'job-0412' }], interviewId: 'iv-2' },
  { id: 'e-9', date: '2026-12-18', start: '09:00', end: '09:30', kind: 'admin', title: 'Year-end placements report due', with: 'Grace Zulu', links: [] },
]

export const TASKS: Task[] = [
  { id: 't-1', title: 'Chase Midlands Dairy for shortlist feedback', due: '2026-12-15', priority: 'High', done: false, links: [{ kind: 'job', id: 'job-0412' }] },
  { id: 't-2', title: 'Book interview for Priya Naidoo', due: '2026-12-16', priority: 'High', done: false, links: [{ kind: 'candidate', id: 'c-102' }] },
  { id: 't-3', title: 'Send POPIA consent request to Ayanda Phiri', due: '2026-12-16', priority: 'Normal', done: true, links: [{ kind: 'candidate', id: 'c-106' }] },
  { id: 't-4', title: 'Reference check for Sipho Mthembu', due: '2026-12-17', priority: 'Normal', done: false, links: [{ kind: 'candidate', id: 'c-101' }] },
  { id: 't-5', title: 'Update placements for the year-end report', due: '2026-12-18', priority: 'Normal', done: false, links: [] },
  { id: 't-6', title: 'Confirm start date paperwork for Nkosinathi', due: '2026-12-21', priority: 'Normal', done: false, links: [{ kind: 'candidate', id: 'c-109' }] },
]

const SCORE_CRITERIA = ['Technical skills', 'Safety awareness', 'Communication', 'Culture fit']

export const blankScorecard = () => SCORE_CRITERIA.map((criterion) => ({ criterion, score: 0 }))

export const INTERVIEWS: Interview[] = [
  {
    id: 'iv-1', applicationId: 'ap-6', candidateId: 'c-103', jobId: 'job-0421',
    date: '2026-12-16', start: '11:00', end: '12:00', mode: 'Teams', where: 'Microsoft Teams',
    interviewers: ['Sne Magubane', 'Coastal Packaging plant manager'], status: 'Scheduled',
    scorecard: blankScorecard(), notes: '',
  },
  {
    id: 'iv-2', applicationId: 'ap-7', candidateId: 'c-103', jobId: 'job-0412',
    date: '2026-12-17', start: '10:30', end: '11:30', mode: 'On site', where: 'Midlands Dairy Co., Howick',
    interviewers: ['Sne Magubane', 'Thandi Dlamini'], status: 'Scheduled',
    scorecard: blankScorecard(), notes: '',
  },
  {
    id: 'iv-3', applicationId: 'ap-8', candidateId: 'c-101', jobId: 'job-0412',
    date: '2026-12-10', start: '09:00', end: '10:00', mode: 'Teams', where: 'Microsoft Teams',
    interviewers: ['Sne Magubane'], status: 'Completed',
    scorecard: [
      { criterion: 'Technical skills', score: 5 },
      { criterion: 'Safety awareness', score: 4 },
      { criterion: 'Communication', score: 4 },
      { criterion: 'Culture fit', score: 5 },
    ],
    notes: 'Strong PLC fault finding. Walked through a gearbox failure he solved at his current plant. Available on one month notice.',
    recommendation: 'Advance',
  },
  {
    id: 'iv-4', applicationId: 'ap-9', candidateId: 'c-104', jobId: 'job-0412',
    date: '2026-12-08', start: '14:00', end: '15:00', mode: 'Phone', where: 'Phone',
    interviewers: ['Sne Magubane'], status: 'Completed',
    scorecard: [
      { criterion: 'Technical skills', score: 4 },
      { criterion: 'Safety awareness', score: 5 },
      { criterion: 'Communication', score: 3 },
      { criterion: 'Culture fit', score: 4 },
    ],
    notes: 'Solid millwright, less PLC depth than Sipho. Would relocate from Newcastle.',
    recommendation: 'Advance',
  },
]

export const CALLS: CallRecord[] = [
  {
    id: 'call-1', direction: 'Outgoing', contact: 'Sipho Mthembu', number: '+27 82 555 0101',
    date: '2026-12-16', time: '09:32', duration: 754, links: [{ kind: 'candidate', id: 'c-101' }], recorded: true,
    summary: 'Sipho is still keen on the Midlands Dairy role and can start on 1 February. He confirmed his trade test certificate and asked about shift allowances.',
    actions: ['Send Sipho the shift allowance details', 'Reference check with his current supervisor'],
    transcript: [
      { at: 0, speaker: 'Sne', text: 'Hi Sipho, it is Sne from Talent One. Is now still a good time?' },
      { at: 6, speaker: 'Sipho', text: 'Yes, perfect, I am on my lunch break.' },
      { at: 11, speaker: 'Sne', text: 'Before we start, this call is recorded for our notes, as you agreed. Midlands Dairy liked your CV and want to meet you on Thursday.' },
      { at: 24, speaker: 'Sipho', text: 'That is great news. Thursday morning works for me.' },
      { at: 98, speaker: 'Sne', text: 'Can you confirm your notice period and earliest start date?' },
      { at: 104, speaker: 'Sipho', text: 'One month notice, so the first of February at the latest.' },
      { at: 351, speaker: 'Sipho', text: 'What do they pay for the night shift? Is there an allowance?' },
      { at: 358, speaker: 'Sne', text: 'There is. I will send you the details by email today.' },
      { at: 702, speaker: 'Sne', text: 'Thanks Sipho, I will send the invite once the client confirms.' },
    ],
    notes: '',
  },
  {
    id: 'call-2', direction: 'Incoming', contact: 'Thandi Dlamini · Midlands Dairy Co.', number: '+27 33 555 0144',
    date: '2026-12-15', time: '16:05', duration: 312, links: [{ kind: 'job', id: 'job-0412' }], recorded: true,
    summary: 'Thandi received the shortlist and wants on-site interviews on Thursday morning. The engineering manager will join.',
    actions: ['Book Thursday interviews in Howick'],
    transcript: [
      { at: 0, speaker: 'Thandi', text: 'Hi Sne, thanks for the shortlist this morning.' },
      { at: 5, speaker: 'Sne', text: 'Pleasure. What did you think?' },
      { at: 9, speaker: 'Thandi', text: 'Sipho and Bongani look strong. Can we meet them on site Thursday morning?' },
      { at: 140, speaker: 'Thandi', text: 'Our engineering manager will sit in, so keep it to an hour each.' },
    ],
    notes: '',
  },
  {
    id: 'call-3', direction: 'Missed', contact: 'Tumi Masilela', number: '+27 71 555 0105',
    date: '2026-12-15', time: '12:47', duration: 0, links: [{ kind: 'candidate', id: 'c-105' }], recorded: false,
    notes: '',
  },
  {
    id: 'call-4', direction: 'Outgoing', contact: 'Ayanda Phiri', number: '+27 83 555 0106',
    date: '2026-12-15', time: '15:02', duration: 486, links: [{ kind: 'candidate', id: 'c-106' }], recorded: false,
    notes: 'Screening call. Did not consent to recording. Open to relocating to Howick for the right package.',
  },
  {
    id: 'call-5', direction: 'Outgoing', contact: 'Mark Reddy · Hilton Engineering', number: '+27 31 555 0198',
    date: '2026-12-11', time: '10:20', duration: 268, links: [{ kind: 'job', id: 'job-0398' }], recorded: true,
    summary: 'Mark confirmed the instrument technician budget and asked for interview slots next week.',
    actions: ['Send three interview slots'],
    transcript: [
      { at: 0, speaker: 'Sne', text: 'Hi Mark, quick one on the instrument technician role.' },
      { at: 8, speaker: 'Mark', text: 'Sure. Budget is approved, so we can move ahead.' },
      { at: 190, speaker: 'Mark', text: 'Send me three slots for next week and we will start with Priya.' },
    ],
    notes: '',
  },
]
