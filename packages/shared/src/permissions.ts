// What each department may do, beyond which pages it sees. The apps use
// can() to show or hide controls; the reducer checks it too, and the server
// will apply the same table to every request.

import type { Role } from './types'

export type Permission = 'candidates.view' | 'candidates.add' | 'jobs.manage' | 'leads.add' | 'campaigns.send' | 'signals.view' | 'leads.edit' | 'sla.create' | 'sla.approve'

const MATRIX: Record<Permission, Role[]> = {
  /** Candidates and CVs: Recruitment, and managers who oversee it. Never HR or Sales. */
  'candidates.view': ['recruitment', 'management'],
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
}
