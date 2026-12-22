// What each department may do, beyond which pages it sees. The apps use
// can() to show or hide controls; the reducer checks it too, and the server
// will apply the same table to every request.

import type { Role } from './types'

export type Permission = 'candidates.view' | 'candidates.add' | 'jobs.manage' | 'leads.add' | 'campaigns.send' | 'signals.view' | 'leads.edit' | 'sla.create' | 'sla.approve' | 'leaderboard.manage' | 'admin.manage' | 'tickets.manage' | 'calls.records' | 'calls.delete'

/** Who may do what. The server checks the same table on every request. */
export const MATRIX: Record<Permission, Role[]> = {
  /** Candidates, CVs, jobs, matches and interviews: Recruitment only. */
  'candidates.view': ['recruitment'],
  /** Only recruiters bring new people into the talent pool. */
  'candidates.add': ['recruitment'],
  /** Only recruiters create, edit, delete and share job posts. */
  'jobs.manage': ['recruitment'],
  /** Sales finds leads; HR and managers hand leads over too. */
  'leads.add': ['sales', 'hr', 'management'],
  /** Bulk email goes out under Sales's or a manager's name only. */
  'campaigns.send': ['sales', 'management'],
  /** Companies found hiring online, for HR and Sales to approach. */
  'signals.view': ['hr', 'sales', 'management'],
  /** Sales owns a lead once it exists: only Sales and managers move, assign or close it. HR follows it read-only. */
  'leads.edit': ['sales', 'management'],
  /** Sales drafts and sends SLA proposals. */
  'sla.create': ['sales', 'management'],
  /** HR or a manager signs off the terms before a client sees them. */
  'sla.approve': ['hr', 'management'],
  /** Managers add, correct and remove people on the leaderboard. */
  'leaderboard.manage': ['management'],
  /** Users, roles, security agents and alerts, and the audit log. */
  'admin.manage': ['it_admin'],
  /** See every ticket and answer it. Everyone else sees only their own. */
  'tickets.manage': ['it_admin'],
  /** Every call on every extension: see, export, print, note, tag, flag and archive. */
  'calls.records': ['hr', 'management'],
  /** Deleting call records and their recordings for good. */
  'calls.delete': ['management'],
}

export function can(role: Role | undefined, permission: Permission): boolean {
  return !!role && MATRIX[permission].includes(role)
}

export const PERMISSION_DENIED: Record<Permission, string> = {
  'candidates.view': 'Candidates and CVs are only open to Recruitment.',
  'candidates.add': 'Only recruiters can add candidates.',
  'jobs.manage': 'Only recruiters can change or share job posts.',
  'leads.add': 'Only Sales, HR and managers can add leads.',
  'campaigns.send': 'Only Sales and managers can send campaigns.',
  'signals.view': 'Only HR, Sales and managers see companies hiring.',
  'leads.edit': 'Sales owns this lead. You can call, email and add notes.',
  'sla.create': 'Only Sales and managers write SLA proposals.',
  'sla.approve': 'Only HR or a manager can approve SLA proposals.',
  'leaderboard.manage': 'Only managers can change the leaderboard.',
  'admin.manage': 'Only IT Admin can manage users and security.',
  'tickets.manage': 'Only IT Admin answers tickets.',
  'calls.records': 'Only HR and managers see the company call records.',
  'calls.delete': 'Only a manager can delete call records.',
}

/** Plain names for the permissions table IT admin sees. */
export const PERMISSION_LABELS: Record<Permission, string> = {
  'candidates.view': 'See candidates, CVs, jobs and interviews',
  'candidates.add': 'Add candidates',
  'jobs.manage': 'Create, edit and share job posts',
  'leads.add': 'Add leads',
  'leads.edit': 'Move, assign and close leads',
  'signals.view': 'See companies hiring',
  'campaigns.send': 'Send campaigns',
  'sla.create': 'Write SLA proposals',
  'sla.approve': 'Approve SLA proposals',
  'leaderboard.manage': 'Add, edit and remove people on the leaderboard',
  'admin.manage': 'Manage users, security agents and the audit log',
  'tickets.manage': 'Answer support tickets',
  'calls.records': 'See, export and print every call on every extension',
  'calls.delete': 'Delete call records and recordings',
}
