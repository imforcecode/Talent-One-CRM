// Seed data for IT Admin's control room. Fictional people and events.

import type { AuditEntry, SecurityAgent, SecurityAlert, Ticket, WatchSource } from './security'

/** The AI agents that watch the system around the clock. */
export const SECURITY_AGENTS: SecurityAgent[] = [
  { id: 'signin-watch', name: 'Sign-in watcher', icon: 'log-in', watches: 'Microsoft 365 sign-ins: failed two-factor, new devices, sign-ins from unusual places, accounts outside the company', lastRun: '2 min ago', every: 'Live' },
  { id: 'access-watch', name: 'Access watcher', icon: 'key', watches: 'Role changes, blocked page visits, people opening records their role can’t see', lastRun: '2 min ago', every: 'Live' },
  { id: 'data-guard', name: 'POPIA data guard', icon: 'shield', watches: 'Bulk exports, CV downloads, personal data in outgoing mail, marketing to people who opted out', lastRun: '5 min ago', every: 'Every 5 min' },
  { id: 'code-scanner', name: 'Code & dependency scanner', icon: 'code', watches: 'The app’s code and the packages it uses, for known weaknesses and unsafe code', lastRun: '06:00', every: 'Daily 06:00 and on every change' },
  { id: 'secret-scanner', name: 'Secret leak watcher', icon: 'lock', watches: 'Passwords, API keys and tokens committed to code, pasted into notes or sent by mail', lastRun: '06:00', every: 'On every change' },
  { id: 'health-watch', name: 'App & database health', icon: 'activity', watches: 'The web app, the API and the database: uptime, errors, slow pages, backups', lastRun: '1 min ago', every: 'Every minute' },
]

/** Where the agents look. Today some come from built-in checks; later the repo, app and database connect directly. */
export const WATCH_SOURCES: WatchSource[] = [
  { id: 'repo', kind: 'github', label: 'GitHub repository', value: 'imforcecode/Talent-One-CRM', connected: false, hint: 'owner/repository' },
  { id: 'app', kind: 'url', label: 'App address', value: 'https://crm.talentone.example', connected: false, hint: 'https://…' },
  { id: 'api', kind: 'url', label: 'API address', value: 'https://api.talentone.example', connected: false, hint: 'https://…' },
  { id: 'db', kind: 'database', label: 'Database', value: 'talentone-prod (read-only monitor)', connected: false, hint: 'Name of the monitor connection' },
]

export const SECURITY_ALERTS: SecurityAlert[] = [
  {
    id: 'al-1', agentId: 'signin-watch', severity: 'high', status: 'open', at: '2026-12-16T13:52',
    title: 'Sign-in blocked: account outside the company',
    detail: '3 attempts to sign in as recruiter@talentone-hr.example, a look-alike domain. Microsoft 365 rejected all three.',
    who: 'Unknown', summary: 'Someone tried a look-alike company address. Nothing got in: only talentone.example accounts can sign in.',
    action: 'Report the look-alike domain to Microsoft and warn staff about phishing mail from it.',
  },
  {
    id: 'al-2', agentId: 'data-guard', severity: 'medium', status: 'investigating', at: '2026-12-16T11:15',
    title: 'Unusual export: 180 leads in one go',
    detail: 'Cora-Lee exported 180 leads to a spreadsheet. Her usual export is under 30.',
    who: 'Cora-Lee', summary: 'Large export, likely for the Q1 campaign. The file holds business contacts only.',
    action: 'Ask Cora-Lee what the export was for. If it was the campaign, close this.',
  },
  {
    id: 'al-3', agentId: 'code-scanner', severity: 'medium', status: 'open', at: '2026-12-16T06:00',
    title: 'Package with a known weakness',
    detail: 'A date-picker package used by the web app has a published weakness (cross-site scripting in an unused option).',
    who: 'App code', summary: 'We don’t use the affected option, but the fix is a minor version update.',
    action: 'Update the package in the next release.',
  },
  {
    id: 'al-4', agentId: 'access-watch', severity: 'low', status: 'open', at: '2026-12-16T09:40',
    title: 'Blocked page visit',
    detail: 'Naledi Khumalo (HR) typed the address of the Candidates page and was sent back to her dashboard.',
    who: 'Naledi Khumalo', summary: 'Likely an old bookmark. HR can’t see candidates, and the block worked.',
    action: 'No action needed. Close it, or remind HR the page moved to Recruitment.',
  },
  {
    id: 'al-5', agentId: 'secret-scanner', severity: 'critical', status: 'resolved', at: '2026-12-14T16:20',
    title: 'API key pasted into a lead note',
    detail: 'A test API key was pasted into a note on a lead. The note was hidden and the key was revoked.',
    who: 'Ryan Govender', summary: 'Key revoked within 4 minutes. No use of it was seen.',
    action: 'Done. Remind the team never to paste keys into the CRM.',
  },
]

export const SECURITY_TREND = {
  weeks: ['26 Oct', '2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec', '14 Dec'],
  series: [
    { id: 'blocked', label: 'Sign-ins blocked', color: '#257de0', values: [4, 6, 3, 7, 5, 9, 6, 8] },
    { id: 'alerts', label: 'Alerts raised', color: '#f47230', values: [3, 5, 2, 4, 6, 4, 5, 5] },
    { id: 'tickets', label: 'Tickets opened', color: '#00b894', values: [6, 4, 7, 5, 8, 6, 9, 7] },
    { id: 'critical', label: 'Critical alerts', color: '#f2a600', values: [0, 1, 0, 0, 1, 0, 0, 1] },
  ],
}

export const TICKETS: Ticket[] = [
  {
    id: 'tk-1', number: 1042, subject: 'Can’t sign in on my new phone', category: 'Access', priority: 'High', status: 'open',
    from: { name: 'Cora-Lee', email: 'cora-lee@talentone.example', role: 'sales' }, createdAt: '2026-12-16T08:10',
    messages: [{ by: 'Cora-Lee', it: false, at: '2026-12-16T08:10', text: 'I got a new phone and the Microsoft Authenticator code doesn’t work any more. I can still sign in on my laptop.' }],
    suggestion: 'Hi Cora-Lee,\n\nI’ve reset your two-factor sign-in. Open the CRM on your new phone, sign in, and Microsoft will ask you to set up Authenticator again. It takes about two minutes.\n\nThabo',
  },
  {
    id: 'tk-2', number: 1041, subject: 'Calls page shows an error', category: 'Bug', priority: 'Normal', status: 'in_progress',
    from: { name: 'Sne Magubane', email: 'sne.magubane@talentone.example', role: 'recruitment' }, createdAt: '2026-12-15T15:30',
    messages: [
      { by: 'Sne Magubane', it: false, at: '2026-12-15T15:30', text: 'When I open a recording from last week, the page says “Something went wrong”.' },
      { by: 'Thabo Nkosi', it: true, at: '2026-12-15T16:05', text: 'Thanks Sne, I can see it too. Looking into it now.' },
    ],
    suggestion: 'Hi Sne,\n\nFixed: older recordings were stored in a different folder. They open again now. Let me know if any still don’t.\n\nThabo',
  },
  {
    id: 'tk-3', number: 1040, subject: 'Suspicious email asking for my password', category: 'Security', priority: 'High', status: 'waiting',
    from: { name: 'Naledi Khumalo', email: 'naledi.khumalo@talentone.example', role: 'hr' }, createdAt: '2026-12-15T10:02',
    messages: [
      { by: 'Naledi Khumalo', it: false, at: '2026-12-15T10:02', text: 'I got an email “from IT” asking me to confirm my password on a link. I didn’t click it.' },
      { by: 'Thabo Nkosi', it: true, at: '2026-12-15T10:20', text: 'Good catch, that’s phishing. Please forward it to me as an attachment and then delete it.' },
    ],
    suggestion: 'Hi Naledi,\n\nThanks, I’ve blocked the sender for everyone. IT will never ask for your password.\n\nThabo',
  },
  {
    id: 'tk-4', number: 1038, subject: 'Need access to Reports', category: 'Access', priority: 'Low', status: 'resolved',
    from: { name: 'Ruth Pillay', email: 'ruth.pillay@talentone.example', role: 'management' }, createdAt: '2026-12-13T09:00',
    messages: [
      { by: 'Ruth Pillay', it: false, at: '2026-12-13T09:00', text: 'Can I see HR’s reports too?' },
      { by: 'Thabo Nkosi', it: true, at: '2026-12-13T09:30', text: 'Done: Reports is in your menu under Insights.' },
    ],
  },
]

export const AUDIT_LOG: AuditEntry[] = [
  { id: 'au-1', at: '2026-12-16T13:52', actor: 'Microsoft 365', action: 'Sign-in blocked', target: 'recruiter@talentone-hr.example', level: 'warning' },
  { id: 'au-2', at: '2026-12-16T11:15', actor: 'Cora-Lee', action: 'Exported leads', target: '180 leads', level: 'warning' },
  { id: 'au-3', at: '2026-12-16T09:40', actor: 'Naledi Khumalo', action: 'Page blocked', target: '/candidates', level: 'warning' },
  { id: 'au-4', at: '2026-12-16T08:02', actor: 'Ruth Pillay', action: 'Signed in', target: 'Web, Durban', level: 'info' },
  { id: 'au-5', at: '2026-12-15T17:20', actor: 'Cora-Lee', action: 'Sent proposal for approval', target: 'Highveld Forge Works', level: 'info' },
  { id: 'au-6', at: '2026-12-15T12:00', actor: 'Thabo Nkosi', action: 'Switched off account', target: 'Jacques Botha', level: 'info' },
  { id: 'au-7', at: '2026-12-14T16:24', actor: 'Secret leak watcher', action: 'Revoked API key', target: 'Lead note on Karoo Freightlines', level: 'warning' },
]
